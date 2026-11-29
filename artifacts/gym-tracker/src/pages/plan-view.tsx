import { useParams, Link } from "wouter";
import { parseISO } from "date-fns";
import { ArrowLeft, Pencil, Play } from "lucide-react";
import { useGetPlan, useListSessions, getGetPlanQueryKey, type PlanExerciseRecord } from "@workspace/api-client-react";
import { BpButton, Card, SectionLabel } from "@/components/bumper";
import { cleanName, daysBetween, equipmentOf, formatKg, formatTime, groupBySuperset, isTimed, lastDoneByPlan } from "@/lib/training";
import { useStartWorkout } from "@/lib/start-workout";
import { useGoBack } from "@/lib/go-back";

function lastDoneLabel(date: string | undefined): string {
  if (!date) return "Not done yet";
  const days = daysBetween(parseISO(date), new Date());
  if (days <= 0) return "Done today";
  if (days === 1) return "Done yesterday";
  return `Done ${days} days ago`;
}

/** "3 × 6" with the weight below, or the time for a timed exercise. */
function Target({ ex }: { ex: PlanExerciseRecord }) {
  const equipment = equipmentOf(ex);
  if (isTimed(equipment)) {
    const time = ex.targetSeconds != null ? formatTime(ex.targetSeconds) : null;
    return <span className="tabular">{ex.targetSets > 1 ? `${ex.targetSets} × ${time ?? "?"}` : time}</span>;
  }
  return (
    <span className="text-right">
      <span className="block tabular font-bold">
        {ex.targetSets} × {ex.targetReps}
      </span>
      {ex.targetWeightKg != null && ex.targetWeightKg > 0 && <span className="block tabular text-[13px] text-bp-muted">{formatKg(ex.targetWeightKg)} kg</span>}
    </span>
  );
}

function ExerciseRow({ ex }: { ex: PlanExerciseRecord }) {
  return (
    <li className="py-3 first:pt-0 last:pb-0 border-b border-bp-line last:border-b-0">
      <div className="flex justify-between items-start gap-3">
        <p className="font-bold text-[16px] leading-snug min-w-0">{ex.name}</p>
        <Target ex={ex} />
      </div>
      {ex.notes && <p className="text-[15px] leading-relaxed text-bp-muted mt-1">{ex.notes}</p>}
    </li>
  );
}

/** A plan to read before starting it; editing lives on its own screen. */
export default function PlanViewPage() {
  const { id } = useParams<{ id: string }>();
  const goBack = useGoBack("/plans");
  const { data: plan, isLoading } = useGetPlan(id, { query: { queryKey: getGetPlanQueryKey(id) } });
  const { data: sessions } = useListSessions({ limit: 30 });
  const { start, isPending } = useStartWorkout();

  if (isLoading) return <p className="py-16 text-center text-bp-muted text-sm">Loading plan</p>;
  if (!plan) {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-sm text-bp-muted">This plan does not exist any more.</p>
        <Link href="/plans" className="font-bold underline">
          Go to plans
        </Link>
      </div>
    );
  }

  const exercises = plan.exercises.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const groups = groupBySuperset(exercises);
  const lastDone = sessions ? lastDoneByPlan([plan], sessions).get(plan.id)?.date : undefined;

  return (
    <div className="space-y-5 pb-4">
      <div className="flex justify-between items-center gap-3 -mt-2">
        <button type="button" onClick={goBack} aria-label="Back" title="Back" className="h-11 w-11 shrink-0 inline-flex items-center justify-center rounded-[10px] bg-bp-surface-2">
          <ArrowLeft className="w-[18px] h-[18px]" aria-hidden="true" />
        </button>
        <Link
          href={`/plans/${plan.id}/edit`}
          aria-label={`Edit ${cleanName(plan.name)}`}
          title="Edit plan"
          data-testid="button-edit-plan"
          className="h-11 w-11 shrink-0 inline-flex items-center justify-center rounded-[10px] bg-bp-surface-2"
        >
          <Pencil className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="space-y-1">
        <h1 className="font-display font-extrabold text-[32px] leading-[34px] tracking-[-0.02em]">{cleanName(plan.name)}</h1>
        <p className="text-[13px] font-medium text-bp-muted">
          {exercises.length} {exercises.length === 1 ? "exercise" : "exercises"}
          {sessions && `, ${lastDoneLabel(lastDone).toLowerCase()}`}
        </p>
      </div>

      <BpButton variant="cta" onClick={() => start(plan)} disabled={isPending} data-testid="button-start-plan">
        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
        {isPending ? "Starting" : "Start workout"}
      </BpButton>

      {plan.notes && (
        <section>
          <SectionLabel>Notes</SectionLabel>
          <Card>
            <p className="text-[15px] leading-relaxed whitespace-pre-line">{plan.notes}</p>
          </Card>
        </section>
      )}

      <section className="space-y-3">
        <SectionLabel className="mb-0">Exercises</SectionLabel>
        {groups.map((g, i) => (
          <Card key={i} className="space-y-3">
            {g.group && g.items.length > 1 && <p className="text-[13px] font-bold text-bp-muted">Superset {g.group}</p>}
            <ul>
              {g.items.map((ex) => (
                <ExerciseRow key={ex.id} ex={ex} />
              ))}
            </ul>
          </Card>
        ))}
      </section>
    </div>
  );
}
