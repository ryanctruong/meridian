import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/react";

export type SourceMode = "external" | "workspace" | "combined";
export type ResearchPlan = {
  title: string;
  overview: string;
  steps: { title: string; question: string; approach: string }[];
  report_sections: string[];
};
export type ResearchRun = {
  id: string;
  workspace_id: string;
  question: string;
  source_mode: SourceMode;
  source_documents: { id: string; name: string }[];
  plan: ResearchPlan;
  status: "awaiting_approval" | "approved";
  revision: number;
  created_at: string;
  updated_at: string;
  approved_at: string | null;
};
const apiBase = (import.meta.env.VITE_API_BASE_URL || "/api").replace(
  /\/$/,
  "",
);

export function useResearch(workspaceId: string) {
  const { getToken } = useAuth();
  const [runs, setRuns] = useState<ResearchRun[]>([]);
  const [selected, setSelected] = useState<ResearchRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(false);
  const epoch = useRef(0);
  const saving = useRef(false);
  const pending = useRef<{
    id: string;
    question: string;
    source_mode: SourceMode;
  } | null>(null);
  const controllers = useRef(new Set<AbortController>());
  const request = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const controller = new AbortController();
      controllers.current.add(controller);
      const timeout = setTimeout(() => controller.abort(), 90000);
      try {
        const token = await getToken();
        if (controller.signal.aborted) throw new Error("Request cancelled.");
        if (!token)
          throw new Error("Your session has ended. Please sign in again.");
        const response = await fetch(
          `${apiBase}/workspaces/${encodeURIComponent(workspaceId)}/research${path}`,
          {
            ...options,
            signal: controller.signal,
            cache: "no-store",
            headers: {
              Authorization: `Bearer ${token}`,
              ...(options.body ? { "Content-Type": "application/json" } : {}),
            },
          },
        );
        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(
            typeof body?.detail === "string"
              ? body.detail
              : "Unable to load or save research. Please try again.",
          );
        }
        return await response.json();
      } catch (cause) {
        if (controller.signal.aborted)
          throw new Error(
            "The request was interrupted or took too long. Try again to recover your saved plan.",
          );
        throw cause;
      } finally {
        clearTimeout(timeout);
        controllers.current.delete(controller);
      }
    },
    [getToken, workspaceId],
  );

  const reload = useCallback(async () => {
    const generation = epoch.current;
    try {
      const rows: ResearchRun[] = await request("");
      if (mounted.current && generation === epoch.current) {
        setRuns(rows);
        setError("");
      }
    } catch (cause) {
      if (mounted.current && generation === epoch.current)
        setError(
          cause instanceof Error
            ? cause.message
            : "Unable to load research plans.",
        );
    } finally {
      if (mounted.current && generation === epoch.current) setLoading(false);
    }
  }, [request]);
  useEffect(() => {
    mounted.current = true;
    const generation = ++epoch.current;
    request("")
      .then((rows: ResearchRun[]) => {
        if (mounted.current && generation === epoch.current) setRuns(rows);
      })
      .catch((cause) => {
        if (mounted.current && generation === epoch.current)
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load research plans.",
          );
      })
      .finally(() => {
        if (mounted.current && generation === epoch.current) setLoading(false);
      });
    const active = controllers.current;
    return () => {
      mounted.current = false;
      epoch.current = generation + 1;
      for (const controller of active) controller.abort();
    };
  }, [request]);

  const perform = async (action: () => Promise<ResearchRun>) => {
    if (saving.current || loading) return;
    saving.current = true;
    setBusy(true);
    setError("");
    const generation = epoch.current;
    try {
      const run = await action();
      if (mounted.current && generation === epoch.current) {
        setSelected(run);
        setRuns((value) =>
          [run, ...value.filter((item) => item.id !== run.id)].sort(
            (a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at),
          ),
        );
      }
      return run;
    } catch (cause) {
      if (mounted.current && generation === epoch.current)
        setError(
          cause instanceof Error
            ? cause.message
            : "Unable to save this research plan.",
        );
    } finally {
      saving.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const generate = (question: string, source_mode: SourceMode) =>
    perform(async () => {
      const trimmed = question.trim();
      if (
        !pending.current ||
        pending.current.question !== trimmed ||
        pending.current.source_mode !== source_mode
      )
        pending.current = {
          id: crypto.randomUUID(),
          question: trimmed,
          source_mode,
        };
      const run = await request("", {
        method: "POST",
        body: JSON.stringify(pending.current),
      });
      pending.current = null;
      return run;
    });
  const review = (run: ResearchRun, plan: ResearchPlan, approve: boolean) =>
    perform(() =>
      request(`/${encodeURIComponent(run.id)}${approve ? "/approve" : ""}`, {
        method: approve ? "POST" : "PATCH",
        body: JSON.stringify({ revision: run.revision, plan }),
      }),
    );
  const select = (id: string) =>
    perform(() => request(`/${encodeURIComponent(id)}`));
  const reloadPlans = () => {
    if (saving.current) return;
    setLoading(true);
    setError("");
    void reload();
  };
  return {
    runs,
    selected,
    loading,
    busy,
    error,
    reload: reloadPlans,
    generate,
    review,
    select,
  };
}
