// ============================================
// Brain.ai & Skin.ai Diagnostic Engine
// ============================================

const ANALYSIS_API_URL = 'http://127.0.0.1:5000/api/analyze';

interface DiagnosticData {
  image: string | null;
  type: string | null;
}

const session: { [key: string]: DiagnosticData } = {
  brain: { image: null, type: null },
  skin: { image: null, type: null }
};

export function initDiagnostics() {
  setupModule('brain');
  setupModule('skin');
}

function setupModule(mode: 'brain' | 'skin') {
  const uploadZone = document.getElementById(`${mode}-upload`)!;
  const fileInput = document.getElementById(`${mode}-file-input`) as HTMLInputElement;
  const preview = document.getElementById(`${mode}-preview`) as HTMLImageElement;
  const analyzeBtn = document.getElementById(`analyze-${mode}-btn`) as HTMLButtonElement;

  uploadZone.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = (event.target?.result as string).split(',')[1];
      session[mode].image = base64;
      session[mode].type = file.type;

      preview.src = event.target?.result as string;
      preview.style.display = 'block';
      uploadZone.querySelector('p')!.textContent = file.name;
    };
    reader.readAsDataURL(file);
  });

  analyzeBtn.addEventListener('click', () => runAnalysis(mode));
}

async function runAnalysis(mode: 'brain' | 'skin') {
  if (!session[mode].image) {
    alert('Please upload an image first.');
    return;
  }

  const resultsArea = document.getElementById(`${mode}-results`)!;
  const btn = document.getElementById(`analyze-${mode}-btn`) as HTMLButtonElement;
  btn.disabled = true;
  const originalText = btn.textContent;
  btn.textContent = 'ANALYZING...';
  resultsArea.innerHTML = `
    <div class="empty-results">
      <p style="color: var(--lcd-green);">Analysis is processing... Please wait.</p>
    </div>
  `;

  const patient = mode === 'brain'
    ? {
        age: (document.getElementById('brain-age') as HTMLInputElement).value || 'Unknown',
        sex: (document.getElementById('brain-sex') as HTMLSelectElement).value,
        symptoms: (document.getElementById('brain-notes') as HTMLTextAreaElement).value || 'None'
      }
    : {
        location: (document.getElementById('skin-loc') as HTMLInputElement).value || 'Unknown',
        symptoms: (document.getElementById('skin-notes') as HTMLTextAreaElement).value || 'None'
      };

  try {
    const response = await fetch(ANALYSIS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode,
        image: session[mode].image,
        media_type: session[mode].type,
        patient
      })
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || `API Error: ${response.status}`);
    if (!payload.report) throw new Error('The analysis service returned no report.');

    const report = payload.report;
    const findings = report.imaging_findings ?? report.findings ?? [];
    renderReport(mode, {
      ...report,
      summary: report.summary ?? report.cognitive_assessment ?? '',
      analysis: report.abcde_analysis ?? report.analysis ?? '',
      findings: Array.isArray(findings) ? findings.join(', ') : findings,
      features: report.features ?? report.biomarkers ?? report.findings ?? [],
      next_steps: report.next_steps ?? [],
      confidence: report.confidence ?? 'Not provided'
    });
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    resultsArea.innerHTML = `
      <div class="empty-results">
        <p style="color: var(--red-alert);">Analysis Failed: ${message}</p>
      </div>
    `;
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

function renderReport(mode: string, data: any) {
  const container = document.getElementById(`${mode}-results`)!;
  const riskClass = `risk-${data.risk_level.toLowerCase()}`;
  
  const extraSection = mode === 'skin' 
    ? `<h4>ABCDE Analysis</h4><p class="report-content">${data.analysis}</p>`
    : `<h4>Imaging Findings</h4><p class="report-content">${data.findings}</p>`;

  container.innerHTML = `
    <div class="report-card">
      <div class="report-header">
        <div>
          <h3 style="font-family: inherit; font-size: 1.2rem; margin-bottom: 0.2rem;">${mode.toUpperCase()} AI REPORT</h3>
          <p style="font-size: 0.75rem; color: var(--text-muted); font-family: 'DM Mono', monospace;">ID: AID-${Math.random().toString(36).substr(2, 6).toUpperCase()}</p>
        </div>
        <div class="risk-tag ${riskClass}">${data.risk_level} Risk</div>
      </div>

      <div class="report-section">
        <h4>Assessment Summary</h4>
        <p class="report-content" style="font-size: 1.1rem; color: var(--text-primary);">${data.summary}</p>
      </div>

      <div class="report-section">
        ${extraSection}
      </div>

      <div class="report-section">
        <h4>Identified Features</h4>
        <div class="tag-cloud">
          ${(data.features || []).map((f: string) => `<span class="report-tag">${f}</span>`).join('')}
        </div>
      </div>

      <div class="report-section">
        <h4>Recommended Next Steps</h4>
        <ul style="padding-left: 1rem; font-size: 0.9rem;">
          ${(data.next_steps || []).map((s: string) => `<li style="margin-bottom: 0.4rem;">${s}</li>`).join('')}
        </ul>
      </div>

      <div style="margin-top: 2rem; padding: 1rem; background: rgba(255,255,255,0.03); border-radius: 8px; font-size: 0.7rem; color: var(--text-muted);">
        <strong>Disclaimer:</strong> This is a decision-support AI tool (gpt-4o-mini). Accuracy: ${data.confidence}. Consultation with a licensed professional is required for medical diagnosis.
      </div>
    </div>
  `;
}
