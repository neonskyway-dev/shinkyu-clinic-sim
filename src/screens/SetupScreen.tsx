import { useState, type FormEvent } from 'react';
import { Disclaimer } from '../components/Disclaimer';
import { CLINIC_NAME_MAX_LENGTH, DEFAULT_CLINIC_NAME } from '../game/rules';
import { useGame } from '../state/GameContext';

export function SetupScreen() {
  const { dispatch } = useGame();
  const [name, setName] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    dispatch({ type: 'openClinic', name });
  };

  return (
    <main className="setup">
      <div className="setup__bg" aria-hidden="true" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}art/clinic.png)` }} />
      <div className="setup__logo">
        <span className="setup__badge" aria-hidden="true">鍼</span>
        <p className="setup__game">鍼灸院<br />経営シミュレーター</p>
      </div>
      <div className="setup__card">
        <h1 className="setup__title">あなたの鍼灸院を開業しましょう</h1>
        <p className="setup__lead">
          小さな施術室から始まる、院長としての毎日。
          <br />
          まずは院の名前を決めてください。
        </p>
        <form onSubmit={submit} className="setup__form">
          <label htmlFor="clinic-name" className="setup__label">院の名前</label>
          <input
            id="clinic-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={DEFAULT_CLINIC_NAME}
            maxLength={CLINIC_NAME_MAX_LENGTH}
            autoComplete="off"
          />
          <p className="setup__hint">
            {CLINIC_NAME_MAX_LENGTH}文字まで。空欄の場合は「{DEFAULT_CLINIC_NAME}」になります。
          </p>
          <button type="submit" className="btn btn--primary btn--block">開業する</button>
        </form>
      </div>
      <Disclaimer />
    </main>
  );
}
