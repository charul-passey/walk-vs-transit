import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

async function geocode(address: string, city: string): Promise<[number, number]> {
  const query = city ? `${address}, ${city}` : address;
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "walk-vs-transit-app" },
      signal: controller.signal,
    });
    const data = await res.json();
    if (!data || data.length === 0) {
      throw new Error(`Address not found: "${address}". Please try a more specific address.`);
    }
    return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
  } finally {
    clearTimeout(timeout);
  }
}

async function getOSRMRoute(
  profile: string,
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): Promise<{ duration: number; distance: number }> {
  const url = `http://router.project-osrm.org/route/v1/${profile}/${lon1},${lat1};${lon2},${lat2}?overview=false`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    const data = await res.json();
    if (!data.routes || data.routes.length === 0) {
      throw new Error(`No ${profile} route found between these addresses.`);
    }
    return {
      duration: data.routes[0].duration,
      distance: data.routes[0].distance,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { start, end, city } = await req.json();

    if (!start || !end) {
      return NextResponse.json({ error: "Start and end addresses are required." }, { status: 400 });
    }

    const [startCoords, endCoords] = await Promise.all([
      geocode(start, city),
      geocode(end, city),
    ]).catch((err) => {
      throw new Error(err.message || "Address not found, please try a more specific address.");
    });

    const [startLat, startLon] = startCoords;
    const [endLat, endLon] = endCoords;

    const [walkRoute, driveRoute] = await Promise.all([
      getOSRMRoute("foot", startLat, startLon, endLat, endLon),
      getOSRMRoute("driving", startLat, startLon, endLat, endLon),
    ]);

    const walkMinutes = Math.ceil(walkRoute.duration / 60);
    const walkKm = (walkRoute.distance / 1000).toFixed(1);
    const walkCalories = Math.round(walkRoute.distance * 0.06);
    const transitEstimateMinutes = Math.ceil(driveRoute.duration / 60) + 8;

    const prompt = `A user wants to travel from "${start}" to "${end}"${city ? ` in ${city}` : ""}.

Here is the routing data:
- Walking distance: ${walkKm} km
- Walking time: ${walkMinutes} minutes
- Estimated transit time: ~${transitEstimateMinutes} minutes (driving time + 8 min avg wait/walk to stop)
- Calories burned walking: ~${walkCalories} calories

Return ONLY valid JSON in this exact structure:
{
  "verdict": "walk|transit|toss-up",
  "confidence": "high|medium|low",
  "headline": "One-sentence verdict (e.g. 'Walking saves you time and a $3 fare')",
  "walkAnalysis": {
    "assessment": "Is this walk reasonable? Easy stroll, moderate walk, or a hike?",
    "timeContext": "Put the walk time in context (e.g., 'About the length of a podcast episode')",
    "considerations": ["consideration 1", "consideration 2", "consideration 3"]
  },
  "transitAnalysis": {
    "estimatedTime": "${transitEstimateMinutes} minutes (estimated)",
    "note": "Caveat about transit estimate accuracy"
  },
  "comparison": {
    "timeDifference": "Walk is X minutes faster/slower",
    "calorieBurn": "Walking burns ~${walkCalories} calories",
    "costSavings": "Saves ~$2-4 in transit fare"
  },
  "recommendation": "2-3 sentence practical recommendation",
  "tip": "One specific tip relevant to this trip"
}`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system:
        "You are a urban mobility advisor who helps people make smart transportation decisions. You give practical, honest recommendations about walking vs. transit based on time, health, cost, and convenience.",
      messages: [{ role: "user", content: prompt }],
    });

    const rawContent = message.content[0].type === "text" ? message.content[0].text : "";
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Failed to parse analysis response.");
    }
    const analysis = JSON.parse(jsonMatch[0]);

    return NextResponse.json({
      walkMinutes,
      walkKm,
      walkCalories,
      transitEstimateMinutes,
      analysis,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "An unexpected error occurred.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
