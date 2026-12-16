"use client";
import { useTransition } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { deleteRun, reopenRun } from "@/lib/actions/runs";

export function RunActions({ id, completed }: { id: string; completed: boolean }) {
  const [pending, start] = useTransition();
  return (
    <>
      {completed && (
        <button className="btn-secondary" disabled={pending} onClick={() => start(() => reopenRun(id))}>
          <RotateCcw className="h-4 w-4" /> Mark not done
        </button>
      )}
      <button
        className="btn-danger"
        disabled={pending}
        onClick={() => {
          if (confirm("Delete this run? This can't be undone.")) start(() => deleteRun(id));
        }}
      >
        <Trash2 className="h-4 w-4" /> Delete
      </button>
    </>
  );
}
