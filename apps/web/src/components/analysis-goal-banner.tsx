"use client";

import { Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  analysisGoalCopy,
  getAnalysisGoalGuidance,
} from "@/lib/analysis-preferences";
import { useAnalysisGoal } from "@/lib/use-analysis-goal";

export function AnalysisGoalBanner() {
  const goal = useAnalysisGoal();
  const guidance = getAnalysisGoalGuidance(goal);

  return (
    <section className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/5 px-3.5 py-2 text-xs">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Target aria-hidden="true" className="h-4 w-4" />
        </span>
        <p className="text-muted-foreground">
          <span className="font-semibold text-foreground">
            เป้าหมายการวิเคราะห์:
          </span>{" "}
          {guidance.focus}
        </p>
      </div>
      <Badge variant="outline" className="w-fit shrink-0">
        {analysisGoalCopy[goal].label}
      </Badge>
    </section>
  );
}
