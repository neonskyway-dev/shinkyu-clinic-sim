import { describe, expect, it } from 'vitest';
import { getPatient } from '../data/patients';
import { canSubmitAnalysis, evaluateAnalysis, getSelectableFindings } from './analysis';

const sato = getPatient('sato-misaki')!;
const all = sato.questions.map((q) => q.id);

describe('症例の分析', () => {
  it('所見として選べるのは問診で判明した情報だけ', () => {
    expect(getSelectableFindings(sato, []).map((f) => f.id)).toEqual(['f_chief']);
    expect(getSelectableFindings(sato, all)).toHaveLength(sato.facts.length);
  });

  it('所見は1〜上限個、見立ては必須', () => {
    expect(canSubmitAnalysis(sato, all, [], 'h_posture')).toBe(false);
    expect(canSubmitAnalysis(sato, all, ['f_onset'], null)).toBe(false);
    expect(canSubmitAnalysis(sato, all, ['f_onset', 'f_pattern', 'f_desk', 'f_head'], 'h_posture')).toBe(false);
    expect(canSubmitAnalysis(sato, all, ['f_onset', 'f_pattern'], 'h_posture')).toBe(true);
  });

  it('未聴取の所見や重複は選べない', () => {
    expect(canSubmitAnalysis(sato, ['q_onset'], ['f_desk'], 'h_posture')).toBe(false);
    expect(canSubmitAnalysis(sato, all, ['f_onset', 'f_onset'], 'h_posture')).toBe(false);
  });

  it('妥当な見立てと重要所見で「適切」', () => {
    const r = evaluateAnalysis(sato, all, ['f_onset', 'f_pattern', 'f_desk'], 'h_posture')!;
    expect(r.rating).toBe('good');
    expect(r.missedFindings).toHaveLength(0);
  });

  it('一因となる見立ては「おおむね適切」、根拠の乏しい見立ては「再検討」', () => {
    expect(evaluateAnalysis(sato, all, ['f_pattern'], 'h_stress')!.rating).toBe('fair');
    expect(evaluateAnalysis(sato, all, ['f_pattern', 'f_desk'], 'h_serious')!.rating).toBe('retry');
  });

  it('選び漏れと未聴取を区別して返す', () => {
    const r = evaluateAnalysis(sato, ['q_onset', 'q_pattern', 'q_daily'], ['f_onset'], 'h_posture')!;
    expect(r.missedFindings.map((f) => f.id)).toEqual(['f_pattern']);
    expect(r.unheardCount).toBe(1);
  });
});
