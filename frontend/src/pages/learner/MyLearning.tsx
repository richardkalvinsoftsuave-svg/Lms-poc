import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Layout } from "../../components/Layout";
import { api, Enrolment } from "../../api/client";
import { Progress, StatusBadge, Empty, Spinner } from "../../components/ui";
import { IconTile } from "../../components/icons";

export default function MyLearning() {
  const nav = useNavigate();
  const [items, setItems] = useState<Enrolment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { api.myLearning().then(setItems).finally(() => setLoading(false)); }, []);

  if (loading) return <Layout title="My learning"><Spinner label="Loading…" /></Layout>;

  return (
    <Layout title="My learning">
      <div className="page-head">
        <h1 className="page-title">My learning</h1>
        <p className="page-sub">Pick up where you left off. Progress and time spent are tracked per course.</p>
      </div>
      {items.length === 0 ? (
        <div className="card"><Empty icon={<IconTile name="learning" size="lg" tone="slate" />} title="You're not enrolled in any courses"
          hint="Browse the catalog and enrol to get started." /></div>
      ) : (
        <div className="grid grid-2">
          {items.map((e, i) => (
            <motion.div
              key={e.course_id}
              className="card"
              style={{ overflow: "hidden" }}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="card-media">
                <span className="card-media-label">{e.subject_title}</span>
              </div>
              <div className="card-pad">
                <div className="spread mb" style={{ alignItems: "flex-start", marginBottom: 12 }}>
                  <h4 style={{ margin: 0 }}>{e.course_title}</h4>
                  <StatusBadge status={e.status} />
                </div>

                {/* Coursera reports progress as a full-width bar with a plain
                    "x% complete" caption, not a dial. */}
                <Progress pct={e.progress_pct} />
                <div className="spread small muted" style={{ marginTop: 8 }}>
                  <span className="tabular">{Math.round(e.progress_pct)}% complete</span>
                  <span className="tabular">{Math.round((e.time_spent_seconds || 0) / 60)} min spent</span>
                </div>

                <div className="row mt" style={{ gap: 8 }}>
                  <button className="btn btn-primary btn-sm" onClick={() => nav(`/courses/${e.course_id}`)}>
                    {e.progress_pct === 0 ? "Start course" : e.status === "completed" ? "Review course" : "Resume →"}
                  </button>
                  {e.status === "completed" && (
                    <button className="btn btn-ghost btn-sm" onClick={() => nav("/certificates")}>
                      View certificate
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
      <p className="muted small mt">
        <Link to="/catalog">← Back to catalog</Link>
      </p>
    </Layout>
  );
}
