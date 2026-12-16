'use strict';
const {rich}=require('./model.cjs');
const stripNo=s=>String(s??'').replace(/^\s*\d+\s*[۔.\-]\s*/, '');
const urText=s=>String(s??'');
const safe=x=>typeof x==='string'?rich(x):Array.isArray(x)?x.map(safe):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,safe(v)])):x;
      const sheetHtml = (raw, idx) => {
 const paper=safe(raw); const o=paper.objective,s=paper.subjective; for(const k of ['shortQuestions','longQuestions'])s[k]??=[]; for(const k of ['part1HeadingEn','part1HeadingUr','part2BannerEn','part2BannerUr'])s[k]??=''; for(const k of ['classUr','subjectUr','objectiveGroupUr','subjectiveGroupUr','paperCode','serialCode'])paper[k]??=''; o.timeAllowedUr??=o.timeAllowed||'';s.timeAllowedUr??=s.timeAllowed||'';
        const tagHtml = `<div class="paper-tag"><div class="pt-brand"><svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M32 6L9 17.5L32 29L55 17.5L32 6Z" fill="#F8B125"/><path d="M49 20.5V31.5" stroke="#F8B125" stroke-width="2.8" stroke-linecap="round"/><circle cx="49" cy="32.5" r="2.3" fill="#F8B125"/><circle cx="32" cy="31" r="8" fill="#5BA49A"/><path d="M10 36C18 36 25.5 39.5 32 46C38.5 39.5 46 36 54 36V51C46 51 38.5 53.5 32 58C25.5 53.5 18 51 10 51V36Z" fill="#2C2D4A"/></svg><span>Sccuni</span></div><div class="pt-meta"><b>${paper.boardName}</b><span>${paper.classLabel} &middot; ${paper.subject} &middot; ${paper.year} &middot; ${paper.group}</span></div></div>`;
      // Objective rows (RTL: Serial | Questions | A | B | C | D)
      const mcqRowsHtml = paper.objective.mcqs.map(m => `
        <tr data-searchable="true">
          <td class="sr">${m.no}</td>
          <td class="qc">
            <div class="u q-ur" lang="ur">${urText(m.ur)}</div>
            <div class="e q-en">${m.en}</div>
          </td>
          ${m.options.map(o => o.ur.trim() === o.en.trim()
            ? `<td class="opt"><span class="e opt-en same">${o.en}</span></td>`
            : `<td class="opt"><span class="u opt-ur" lang="ur">${urText(o.ur)}</span><span class="e opt-en">${o.en}</span></td>`
          ).join("")}
        </tr>
      `).join("");

      // Part - I short questions
      const shortQuestionsHtml = paper.subjective.shortQuestions.map(sq => `
        <div class="sq-block">
          <div class="q-row q-head" data-searchable="true">
            <div class="q-marks">${sq.marks}</div>
            <div class="pair">
              <div class="u heavy q-ur" lang="ur">${urText(stripNo(sq.headingUr))}</div>
              <div class="e q-en">${sq.headingEn}</div>
            </div>
            <div class="u q-num"><span class="lat">${sq.qNo}</span>۔</div>
          </div>
          ${sq.parts.map(p => `
            <div class="q-row q-sub" data-searchable="true">
              <div></div>
              <div class="pair">
                <div class="sp">
                  <span class="roman">(${p.label})</span>
                  <span class="u q-ur" lang="ur">${urText(p.ur)}</span>
                </div>
                <div class="e q-en">${p.en}</div>
              </div>
              <div></div>
            </div>
          `).join("")}
        </div>
      `).join("");

      // Part - II long questions
      const longQuestionsHtml = paper.subjective.longQuestions.map(lq => lq.parts.map((pt, i) => {
        const isNum = /^\d+$/.test(lq.qNo);
        const prefix = stripNo(pt.urPrefix || "");
        return `
          <div class="q-row" data-searchable="true">
            <div class="q-marks">${pt.marks}</div>
            <div>
              ${pt.arabicText ? `<div class="hadees" lang="ar">${pt.arabicText}</div>` : ""}
              <div class="pair">
                <div class="u q-ur" lang="ur">${prefix} ${urText(pt.ur)}</div>
                <div class="e q-en">${pt.en}</div>
              </div>
              ${pt.orUr ? `
                <div class="or-line">OR / یا</div>
                <div class="pair">
                  <div class="u q-ur" lang="ur">${urText(pt.orUr)}</div>
                  <div class="e q-en">${pt.orEn}</div>
                </div>` : ""}
            </div>
            <div class="u q-num">${i === 0 && isNum ? `<span class="lat">${lq.qNo}</span>۔` : ""}</div>
          </div>`;
      }).join("")).join("");

      const starSVG = '<svg viewBox="0 0 60 58"><path d="M30 3 L37 22 H57 L41 34 L47 54 L30 42 L13 54 L19 34 L3 22 H23 Z"/></svg>';

        return `<article class="exam-paper-sheet lang-both">

            <!-- Page 1: Objective -->
            <section class="paper-page obj-page">
              ${tagHtml}
              <div class="obj-head">
                <div class="obj-roll"><span class="u" lang="ur">رول نمبر:</span></div>
                ${paper.stars ? `<div class="obj-stars" aria-hidden="true">${starSVG.repeat(4)}</div>` : ""}
                <div class="obj-title">
                  <div class="u cls" lang="ur">${paper.classUr}</div>
                  <div class="u sub" lang="ur">${paper.subjectUr} (حصہ معروضی) ${paper.objectiveGroupUr}</div>
                  <div class="meta">
                    <span class="u" lang="ur">وقت: ${urText(paper.objective.timeAllowedUr)}</span>
                    <span class="u" lang="ur">کل نمبر: ${urText(String(paper.objective.maxMarks))}</span>
                  </div>
                </div>
                <div class="obj-code">
                  <div>Objective</div>
                  ${/\d/.test(paper.paperCode) ? `<div>Paper Code</div><div class="num">${paper.paperCode}</div>` : ""}
                </div>
              </div>

              <div class="obj-instr">
                <div class="tag"><span class="u heavy" lang="ur">سوال نمبر</span><b>1</b></div>
                <div class="u heavy txt" lang="ur">${urText("ہر سوال کے چار ممکنہ جوابات A، B، C اور D دیے گئے ہیں۔ جوابی کاپی پر ہر سوال کے سامنے دیے گئے دائروں میں سے درست جواب کے مطابق<br>متعلقہ دائرہ کو مارکر یا پین سے بھر دیجیے۔ ایک سے زیادہ دائروں کو پُر کرنے یا کاٹ کر پُر کرنے کی صورت میں مذکورہ جواب غلط تصور ہوگا۔")}</div>
              </div>

              <table class="mcq">
                <colgroup>
                  <col style="width:6%"><col style="width:42%">
                  <col style="width:12.6%"><col style="width:12.7%"><col style="width:14.2%"><col style="width:12.5%">
                </colgroup>
                <thead>
                  <tr>
                    <th><span class="u heavy" lang="ur">نمبر شمار</span></th>
                    <th class="qh"><span class="u heavy" lang="ur">سوالات</span><span class="slash">/</span><span>Questions</span></th>
                    <th>A</th><th>B</th><th>C</th><th>D</th>
                  </tr>
                </thead>
                <tbody>${mcqRowsHtml}</tbody>
              </table>

              <div class="paper-serial">${paper.serialCode}</div>
              <div class="paper-credit">sccuni.com</div>
            </section>

            <!-- Page 2: Subjective -->
            <section class="paper-page subj-page">
              ${tagHtml}
              <div class="subj-head">
                <div class="subj-roll"><span class="u" lang="ur">رول نمبر:</span></div>
                <div class="u cls" lang="ur">${paper.classUr}</div>
                <div class="u sub" lang="ur">${paper.subjectUr} (حصہ انشائی) ${paper.subjectiveGroupUr}</div>
                <div class="meta">
                  <span class="u" lang="ur">وقت: ${urText(paper.subjective.timeAllowedUr)}</span>
                  <span class="u" lang="ur">کل نمبر: ${urText(String(paper.subjective.maxMarks))}</span>
                </div>
              </div>

              <div class="part1">
                <span>(${paper.subjective.part1HeadingEn}</span><span>:</span>
                <span class="u heavy" lang="ur">${paper.subjective.part1HeadingUr})</span>
              </div>

              ${shortQuestionsHtml}

              <div class="part2">
                <div class="u q-ur" lang="ur">${urText(paper.subjective.part2BannerUr)}</div>
                <div class="e q-en">${paper.subjective.part2BannerEn}</div>
              </div>

              ${longQuestionsHtml}
              ${paper.practical ? `
                <div class="part2">
                  <div class="u q-ur" lang="ur">${urText(paper.practical.bannerUr || "حصہ سوم (عملی)")}</div>
                  <div class="e q-en">${paper.practical.bannerEn || "Part - III (Practical)"}</div>
                </div>
                ${paper.practical.questions.map(q => q.parts.map((pt, i) => `
                  <div class="q-row" data-searchable="true">
                    <div class="q-marks">${pt.marks}</div>
                    <div class="pair"><div class="u q-ur" lang="ur">${urText(pt.urPrefix + " " + pt.ur)}</div><div class="e q-en">${pt.en}</div></div>
                    <div class="u q-num"><span class="lat">${i ? "" : q.qNo}</span></div>
                  </div>`).join("")).join("")}` : ""}

              ${paper.subjectiveSerialCode ? `<div class="paper-serial">${paper.subjectiveSerialCode}</div>` : ""}
              ${paper.sourceNote ? `<div class="source-note">${paper.sourceNote}</div>` : ""}
              <div class="paper-credit">sccuni.com</div>
            </section>
          </article>`;
      };


module.exports=sheetHtml;
