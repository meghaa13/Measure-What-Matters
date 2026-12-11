"use client";
// Chargeback-rate comparison calculator. Everything runs in the browser: no fetch, no storage, no AI.
// Analytics: one bare "helper_used" event the first time a result shows. Nothing typed is ever sent.
import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "../../lib/analytics";
import { parseCount, compare, ordersForWidth, MAX } from "./calc";
import "./helper.css";

const pct = (x) => `${(x * 100).toFixed(2)}%`;
const num = (x) => x.toLocaleString("en-GB");
const ratioTxt = (x) => (x >= 100 ? x.toFixed(0) : x.toFixed(2));

const FIELDS = [
  { id: "n1", label: "Agent orders in the cohort", unit: "orders" },
  { id: "a", label: "Agent orders with a chargeback", unit: "orders" },
  { id: "n2", label: "Human orders in the cohort", unit: "orders" },
  { id: "b", label: "Human orders with a chargeback", unit: "orders" },
];

export default function Helper() {
  const [v, setV] = useState({ n1: "", a: "", n2: "", b: "", w: "" });
  const [copied, setCopied] = useState(false);
  const sent = useRef(false);
  const set = (k) => (e) => { setCopied(false); setV((s) => ({ ...s, [k]: e.target.value })); };

  const r = useMemo(() => {
    const n1 = parseCount(v.n1, { min: 1, max: MAX, label: "Agent orders" });
    const n2 = parseCount(v.n2, { min: 1, max: MAX, label: "Human orders" });
    const errors = {};
    const a = parseCount(v.a, { min: 0, max: MAX, label: "Agent chargebacks" });
    const b = parseCount(v.b, { min: 0, max: MAX, label: "Human chargebacks" });
    const all = { n1, a, n2, b };
    for (const k of Object.keys(all)) if (all[k].error) errors[k] = all[k].error;
    if (!errors.a && n1.value != null && a.value > n1.value) errors.a = "Agent chargebacks cannot be more than agent orders.";
    if (!errors.b && n2.value != null && b.value > n2.value) errors.b = "Human chargebacks cannot be more than human orders.";
    // Target width: optional, decimals allowed, 0.01 to 50 percentage points.
    let target = null, targetError = null;
    const ws = v.w.replace(/[,\s]/g, "");
    if (ws !== "") {
      const x = Number(ws);
      if (!/^\d*\.?\d+$/.test(ws) || !isFinite(x)) targetError = "Target width: enter a number above 0, for example 2.";
      else if (x < 0.01 || x > 50) targetError = "Target width: enter a number from 0.01 to 50 (percentage points).";
      else target = x;
    }
    const missing = ["n1", "a", "n2", "b"].some((k) => all[k].empty);
    const bad = Object.keys(errors).length > 0;
    if (missing || bad) return { errors, targetError, ready: false, missing };
    const res = compare(n1.value, a.value, n2.value, b.value);
    const need = target != null ? ordersForWidth(res.agent.p, target / 100) : undefined;
    return { errors, targetError, ready: true, res, target, need, n1: n1.value, a: a.value, n2: n2.value, b: b.value };
  }, [v]);

  useEffect(() => {
    if (r.ready && !sent.current) { sent.current = true; track("helper_used"); }
  }, [r.ready]);

  const anyTyped = FIELDS.some((f) => v[f.id] !== "");
  const verdictText = !r.ready ? "" :
    r.res.verdict === "higher" ? "Agent rate looks higher" :
    r.res.verdict === "lower" ? "Agent rate looks lower" : "Cannot tell yet";

  const lines = () => {
    const { res } = r;
    const t = [
      "Chargeback-rate comparison (agent vs human orders; chargeback rate, not an approval rate)",
      `Agent: ${num(r.a)} of ${num(r.n1)} = ${pct(res.agent.p)} (95% Wilson ${pct(res.agent.lo)} to ${pct(res.agent.hi)})`,
      `Human: ${num(r.b)} of ${num(r.n2)} = ${pct(res.human.p)} (95% Wilson ${pct(res.human.lo)} to ${pct(res.human.hi)})`,
      res.ratioLo != null ? `Rate ratio agent/human: ${ratioTxt(res.ratio)} (95% interval ${ratioTxt(res.ratioLo)} to ${ratioTxt(res.ratioHi)})`
        : `Rate ratio: ${res.ratio != null ? ratioTxt(res.ratio) + ", " : ""}${res.ratioNote}`,
      `Verdict: ${verdictText}`,
      `Correction applied: ${res.corrected ? "yes (0.5 added to all four cells, MedCalc convention)" : "no"}`,
      "Method: Wilson score intervals; log-method ratio interval, z = 1.96. Small counts make the ratio interval unreliable.",
    ];
    if (r.need != null) t.push(`About ${num(r.need)} agent orders needed for a ${r.target} point-wide interval at the current rate (approximate).`);
    return t.join("\n");
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(lines()); setCopied(true); } catch { setCopied(false); }
  };
  const reset = () => { setV({ n1: "", a: "", n2: "", b: "", w: "" }); setCopied(false); };

  return (
    <section className="cr" aria-labelledby="cr-title">
      <h3 id="cr-title" className="cr-title">Is your agent-order chargeback rate really different?</h3>
      <p className="cr-lead">
        Enter your own counts. This compares <strong>chargeback rate</strong> for agent orders against human orders. It does not
        compare ACI&apos;s approval rate and says nothing about how ACI computes its figure. The numbers stay in your browser.
      </p>
      <p className="cr-hint">Use orders old enough for disputes to arrive, from the same date range for both groups.</p>

      <div className="cr-form">
        {FIELDS.map((f) => (
          <div className="cr-field" key={f.id}>
            <label htmlFor={`cr-${f.id}`}>{f.label} <span className="cr-unit">({f.unit})</span></label>
            <input id={`cr-${f.id}`} type="text" inputMode="numeric" autoComplete="off" placeholder="example only"
              value={v[f.id]} onChange={set(f.id)} aria-invalid={r.errors[f.id] ? "true" : undefined}
              aria-describedby={r.errors[f.id] ? `cr-${f.id}-e` : undefined} />
            {r.errors[f.id] && <p className="cr-err" id={`cr-${f.id}-e`}>{r.errors[f.id]}</p>}
          </div>
        ))}
        <div className="cr-field cr-field-wide">
          <label htmlFor="cr-w">Optional: your target interval width <span className="cr-unit">(percentage points)</span></label>
          <input id="cr-w" type="text" inputMode="decimal" autoComplete="off" placeholder="leave blank to skip"
            value={v.w} onChange={set("w")} aria-invalid={r.targetError ? "true" : undefined}
            aria-describedby={r.targetError ? "cr-w-e" : undefined} />
          {r.targetError && <p className="cr-err" id="cr-w-e">{r.targetError}</p>}
        </div>
      </div>

      <div className="cr-out" aria-live="polite">
        {!r.ready && (
          <p className="cr-empty">
            {Object.keys(r.errors).length ? "Fix the highlighted field to see a result." :
              anyTyped ? "Fill in all four counts." : "Fill in all four counts to see a result."}
          </p>
        )}
        {r.ready && (() => {
          const { res } = r;
          return (
            <>
              <p className={`cr-verdict cr-v-${res.verdict}`}>{verdictText}</p>
              <p className="cr-vnote">Decided by the intervals alone. &quot;Cannot tell yet&quot; is not evidence that agents are no worse.</p>
              <div className="cr-grid">
                <div className="cr-card">
                  <h4>Agent orders</h4>
                  <p className="cr-big">{pct(res.agent.p)}</p>
                  <p>95% range {pct(res.agent.lo)} to {pct(res.agent.hi)}</p>
                  {r.a === 0 && <p className="cr-warn">0 is not the same as safe: the upper bound is {pct(res.agent.hi)}.</p>}
                </div>
                <div className="cr-card">
                  <h4>Human orders</h4>
                  <p className="cr-big">{pct(res.human.p)}</p>
                  <p>95% range {pct(res.human.lo)} to {pct(res.human.hi)}</p>
                  {r.b === 0 && <p className="cr-warn">0 is not the same as safe: the upper bound is {pct(res.human.hi)}.</p>}
                </div>
                <div className="cr-card">
                  <h4>Rate ratio (agent / human)</h4>
                  {res.ratioLo != null ? (
                    <>
                      <p className="cr-big">{ratioTxt(res.ratio)}</p>
                      <p>95% range {ratioTxt(res.ratioLo)} to {ratioTxt(res.ratioHi)}</p>
                    </>
                  ) : (
                    <p className="cr-big cr-small">{res.ratio != null ? `${ratioTxt(res.ratio)}, ` : ""}{res.ratioNote}</p>
                  )}
                </div>
              </div>
              <p className="cr-corr"><strong>Correction applied: {res.corrected ? "yes" : "no"}</strong>
                {res.corrected && " (0.5 added to all four cells, see below)."}</p>
              {res.corrected && <p className="cr-warn">Few chargebacks: treat the ratio as rough.</p>}
              {r.target != null && (
                <p className="cr-need">
                  {r.need == null
                    ? "Orders needed for your target width: not available when the agent rate is 0% or 100%."
                    : `Roughly ${num(r.need)} agent orders would be needed for the interval to be ${r.target} percentage points wide at the current agent rate (approximate).`}
                </p>
              )}
              <div className="cr-actions">
                <button type="button" onClick={copy}>{copied ? "Copied" : "Copy result"}</button>
                <button type="button" className="cr-ghost" onClick={reset}>Reset</button>
              </div>
            </>
          );
        })()}
      </div>

      <details className="cr-method">
        <summary>How this is worked out</summary>
        <ul>
          <li>Rate p = chargebacks / orders, for each group.</li>
          <li>Range for each rate: the Wilson score interval with z = 1.96 (95%): (p + z²/2n ± z·sqrt((p(1−p) + z²/4n)/n)) / (1 + z²/n). It is not cut off by the number of orders; it gives a range even at 0 chargebacks.</li>
          <li>Rate ratio = agent rate / human rate. Its 95% range is exp(ln(RR) ± 1.96·SE), with SE = sqrt(1/a − 1/n₁ + 1/b − 1/n₂), where a and b are the agent and human chargeback counts and n₁ and n₂ the order counts. This equals MedCalc&apos;s form sqrt(1/a + 1/c − 1/(a+b) − 1/(c+d)) in its own cell labels.</li>
          <li>Verdict: &quot;looks higher&quot; only if the whole ratio range is above 1, &quot;looks lower&quot; only if it is all below 1, otherwise &quot;cannot tell yet&quot;. Nothing else changes it.</li>
          <li>Zeros: when a group has 0 chargebacks, the tool adds 0.5 to all four cells (agent chargebacks, agent orders without a chargeback, human chargebacks, human orders without a chargeback), so each order count gains 1, as MedCalc describes. This is a convention, not a correction with a proof behind it, and it changes the ratio. If both groups have 0 chargebacks the ratio is not defined.</li>
          <li>Optional orders needed: n ≈ 4·z²·p(1−p) / w², where w is your target full width as a fraction. A normal approximation, so approximate. Not shown unless you enter a target.</li>
        </ul>
        <p className="cr-caveat"><strong>Small counts.</strong> The ratio range rests on a large-sample approximation and is unreliable when chargeback counts are very small. This tool uses no cut-off for &quot;too small&quot;; it only warns when the 0.5 convention was needed.</p>
        <p className="cr-caveat">It compares chargeback rate, not the approval rate in ACI&apos;s claim. It uses no card-scheme thresholds. Nothing you type is stored or sent anywhere. The site records only that the tool was used, with its usual page and session details.</p>
        <h4 className="cr-src-h">Method sources</h4>
        <ul className="cr-src">
          <li>Wilson interval equation, as printed (eq. 1, attributed to Wilson 1927): Lyles, Weiss and Waller, &quot;Calibrated Bayesian Credible Intervals for Binomial Proportions&quot;, J Stat Comput Simul 90(1):75-89, 2019 Oct 8 (date shown on the PMC page), <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7531056" rel="noopener noreferrer">pmc.ncbi.nlm.nih.gov/articles/PMC7531056</a>. I checked the typeset equation on that page.</li>
          <li>Rate ratio interval and the 0.5 convention: MedCalc manual, &quot;Relative risk and odds ratio&quot;, undated (page shows only a 2026 copyright), accessed 11 Dec 2026, <a href="https://www.medcalc.org/en/manual/relative-risk-odds-ratio.php" rel="noopener noreferrer">medcalc.org/en/manual/relative-risk-odds-ratio.php</a>. I checked the formulas on that page.</li>
          <li>Original Wilson interval: E. B. Wilson (1927), JASA 22(158). Not opened by me; the formula above is taken from the Lyles et al. page.</li>
        </ul>
      </details>
    </section>
  );
}
