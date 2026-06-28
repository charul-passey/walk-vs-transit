"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface Analysis {
  verdict: "walk" | "transit" | "toss-up";
  confidence: "high" | "medium" | "low";
  headline: string;
  walkAnalysis: {
    assessment: string;
    timeContext: string;
    considerations: string[];
  };
  transitAnalysis: {
    estimatedTime: string;
    note: string;
  };
  comparison: {
    timeDifference: string;
    calorieBurn: string;
    costSavings: string;
  };
  recommendation: string;
  tip: string;
}

interface Result {
  walkMinutes: number;
  walkKm: string;
  walkCalories: number;
  transitEstimateMinutes: number;
  analysis: Analysis;
}

const verdictConfig = {
  walk: { bg: "bg-green-50 border-green-200", badge: "bg-green-100 text-green-800", label: "Walk It" },
  transit: { bg: "bg-blue-50 border-blue-200", badge: "bg-blue-100 text-blue-800", label: "Take Transit" },
  "toss-up": { bg: "bg-gray-50 border-gray-200", badge: "bg-gray-100 text-gray-800", label: "Toss-Up" },
};

export default function Home() {
  const [city, setCity] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start, end, city }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
      } else {
        setResult(data);
      }
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const verdict = result?.analysis?.verdict;
  const config = verdict ? verdictConfig[verdict] : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-2">
          <span className="text-lg font-semibold text-gray-900">Walk vs. Transit</span>
        </div>
      </nav>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Walk vs. Transit</h1>
          <p className="text-gray-500 text-lg">Is it faster to just walk?</p>
        </div>

        <Card className="mb-8 shadow-sm">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City (e.g. San Francisco)"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Starting point</label>
                <input
                  type="text"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                  placeholder="Starting point (e.g. 123 Main St)"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Destination</label>
                <input
                  type="text"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                  placeholder="Destination (e.g. Union Square)"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? "Calculating routes..." : "Compare Routes"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {error && (
          <Card className="mb-6 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-700 text-sm">{error}</p>
            </CardContent>
          </Card>
        )}

        {result && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <span>🚶</span> Walking
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-4xl font-bold text-gray-900">{result.walkMinutes}</p>
                    <p className="text-sm text-gray-500">minutes</p>
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>{result.walkKm} km</p>
                    <p>~{result.walkCalories} calories</p>
                  </div>
                  <Separator />
                  <p className="text-sm text-gray-600">{result.analysis.walkAnalysis.assessment}</p>
                </CardContent>
              </Card>

              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <span>🚌</span> Transit (estimated)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-4xl font-bold text-gray-900">~{result.transitEstimateMinutes}</p>
                    <p className="text-sm text-gray-500">minutes</p>
                  </div>
                  <p className="text-sm text-gray-500">Includes avg. wait time</p>
                  <Separator />
                  <p className="text-sm text-gray-600">{result.analysis.transitAnalysis.note}</p>
                </CardContent>
              </Card>
            </div>

            {config && (
              <Card className={`border-2 ${config.bg} shadow-sm`}>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${config.badge}`}>
                      {config.label}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {result.analysis.confidence} confidence
                    </Badge>
                  </div>
                  <p className="text-gray-900 font-medium">{result.analysis.headline}</p>
                </CardContent>
              </Card>
            )}

            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-gray-500 font-medium uppercase tracking-wide">
                  Comparison
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Time</p>
                    <p className="text-sm font-medium text-gray-800">{result.analysis.comparison.timeDifference}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Calories</p>
                    <p className="text-sm font-medium text-gray-800">{result.analysis.comparison.calorieBurn}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Cost</p>
                    <p className="text-sm font-medium text-gray-800">{result.analysis.comparison.costSavings}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-gray-500 font-medium uppercase tracking-wide">
                  Recommendation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-700 leading-relaxed">{result.analysis.recommendation}</p>
                <div className="space-y-2">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Walk considerations</p>
                  <ul className="space-y-1">
                    {result.analysis.walkAnalysis.considerations.map((c, i) => (
                      <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                        <span className="text-gray-400 mt-0.5">-</span>
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="text-sm text-gray-500 italic">{result.analysis.walkAnalysis.timeContext}</p>
              </CardContent>
            </Card>

            <Card className="shadow-sm bg-amber-50 border-amber-100">
              <CardContent className="pt-5">
                <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">Tip</p>
                <p className="text-sm text-amber-900">{result.analysis.tip}</p>
              </CardContent>
            </Card>

            <p className="text-xs text-gray-400 text-center">
              Transit time is estimated. Check Google Maps or Citymapper for exact routes.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
