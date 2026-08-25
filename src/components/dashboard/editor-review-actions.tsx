"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Loader2, CheckCircle2, XCircle, Eye, Calendar, Clock, Send } from "lucide-react";
import type { ArticleStatus } from "@/lib/roles";
import { ARTICLE_STATUS_META } from "@/lib/roles";

export function EditorReviewActions({
  articleId,
  status,
  allowedTargets,
}: {
  articleId: string;
  status: string;
  allowedTargets: ArticleStatus[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleAt, setScheduleAt] = useState("");

  async function transition(to: ArticleStatus, extra?: Record<string, unknown>) {
    setLoading(to);
    try {
      const res = await fetch(`/api/articles/${articleId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: to, ...extra }),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success(`Status: ${ARTICLE_STATUS_META[to].label}`);
        router.refresh();
      } else {
        toast.error(data.error || "Could not update status");
      }
    } catch {
      toast.error("Could not update status");
    } finally {
      setLoading(null);
    }
  }

  const can = (t: ArticleStatus) => allowedTargets.includes(t);

  return (
    <Card>
      <CardHeader><CardTitle className="font-serif text-base">Actions</CardTitle></CardHeader>
      <CardContent className="space-y-2">
        {can("UNDER_REVIEW") && (
          <Button variant="outline" className="w-full justify-start" disabled={loading === "UNDER_REVIEW"} onClick={() => transition("UNDER_REVIEW")}>
            {loading === "UNDER_REVIEW" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Eye className="mr-2 h-4 w-4" />}
            Start review
          </Button>
        )}
        {can("APPROVED") && (
          <Button className="w-full justify-start bg-emerald-600 hover:bg-emerald-700" disabled={loading === "APPROVED"} onClick={() => transition("APPROVED")}>
            {loading === "APPROVED" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
            Approve
          </Button>
        )}
        {can("PUBLISHED") && (
          <Button className="w-full justify-start" disabled={loading === "PUBLISHED"} onClick={() => transition("PUBLISHED")}>
            {loading === "PUBLISHED" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            Publish now
          </Button>
        )}
        {can("SCHEDULED") && (
          <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full justify-start">
                <Calendar className="mr-2 h-4 w-4" /> Schedule
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Schedule publication</DialogTitle>
                <DialogDescription>Choose when this article goes live.</DialogDescription>
              </DialogHeader>
              <div className="space-y-2 py-2">
                <Label htmlFor="schedule">Publish date & time</Label>
                <Input id="schedule" type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setScheduleOpen(false)}>Cancel</Button>
                <Button
                  disabled={!scheduleAt || loading === "SCHEDULED"}
                  onClick={() => {
                    transition("SCHEDULED", { scheduledAt: new Date(scheduleAt).toISOString() });
                    setScheduleOpen(false);
                  }}
                >
                  {loading === "SCHEDULED" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Schedule
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
        {can("REJECTED") && (
          <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full justify-start text-rose-600 hover:text-rose-700">
                <XCircle className="mr-2 h-4 w-4" /> Reject / request changes
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Reject or request changes</DialogTitle>
                <DialogDescription>Leave feedback for the author. They can revise and resubmit.</DialogDescription>
              </DialogHeader>
              <div className="space-y-2 py-2">
                <Label htmlFor="reason">Feedback</Label>
                <Textarea id="reason" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={4} placeholder="Explain what needs to change…" />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
                <Button
                  variant="destructive"
                  disabled={loading === "REJECTED"}
                  onClick={() => {
                    transition("REJECTED", { rejectedReason: rejectReason });
                    setRejectOpen(false);
                    setRejectReason("");
                  }}
                >
                  {loading === "REJECTED" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Send back to author
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
        {can("SUBMITTED") && (
          <Button variant="outline" className="w-full justify-start" disabled={loading === "SUBMITTED"} onClick={() => transition("SUBMITTED")}>
            <Clock className="mr-2 h-4 w-4" /> Return to queue
          </Button>
        )}
        {allowedTargets.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-4">No transitions available from {status}.</p>
        )}
      </CardContent>
    </Card>
  );
}
