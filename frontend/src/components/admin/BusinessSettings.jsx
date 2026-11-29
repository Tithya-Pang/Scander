import Icon from '../common/Icon';
import { useEffect, useState } from 'react';

import {
  getBusinessSettings,
  updateBusinessSettings
} from '../../services/businessSettingsService';


// Normalize opening and closing times
const normalize = (d) => ({
  ...d,
  opens_at: d.opens_at.slice(0, 5),
  closes_at: d.closes_at.slice(0, 5)
});


export default function BusinessSettings() {

  // State variables
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');


  // Update an individual setting
  const set = (k, v) => {
    setDraft(d => ({
      ...d,
      [k]: v
    }));
  };


  // Retrieve business settings
  useEffect(() => {
    getBusinessSettings()
      .then(d => setDraft(normalize(d)))
      .catch(e => setMessage(e.message));
  }, []);


  // Save business settings
  async function save(e) {
    e.preventDefault();

    setBusy(true);
    setMessage('');

    try {
      const d = await updateBusinessSettings({
        ...draft,
        tax_rate: Number(draft.tax_rate),
        khr_per_usd: Number(draft.khr_per_usd)
      });

      setDraft(normalize(d));
      setMessage('Business settings saved.');

    } catch (e) {
      setMessage(e.message);

    } finally {
      setBusy(false);
    }
  }


  // Business settings interface
  return (
    <section className="card a-settings-section">

      <header className="a-settings-section-head">
        <span className="a-settings-section-icon">
          <Icon name="settings" size={22} />
        </span>
        <div>
          <h2>Business & Ordering Settings</h2>
          <p>Daily hours use Cambodia time. Menu prices and stored order totals remain in USD.</p>
        </div>
      </header>

      {draft && (
        <form
          className="sc-settings-fields"
          onSubmit={save}
        >
          <fieldset disabled={busy}>

            {/* Accept New Orders */}
            <label>
              <input
                type="checkbox"
                checked={draft.accept_orders}
                onChange={e =>
                  set('accept_orders', e.target.checked)
                }
              />
              Accept new orders
            </label>


            {/* Enforce Opening Hours */}
            <label>
              <input
                type="checkbox"
                checked={draft.enforce_hours}
                onChange={e =>
                  set('enforce_hours', e.target.checked)
                }
              />
              Enforce opening hours
            </label>


            {/* Opening Time */}
            <label>
              Opening time

              <input
                type="time"
                required
                value={draft.opens_at}
                onChange={e =>
                  set('opens_at', e.target.value)
                }
              />
            </label>


            {/* Closing Time */}
            <label>
              Closing time

              <input
                type="time"
                required
                value={draft.closes_at}
                onChange={e =>
                  set('closes_at', e.target.value)
                }
              />
            </label>


            {/* Tax Rate */}
            <label>
              Tax (%)

              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                required
                value={draft.tax_rate}
                onChange={e =>
                  set('tax_rate', e.target.value)
                }
              />
            </label>


            {/* Display Currency */}
            <label>
              Customer display currency

              <select
                value={draft.display_currency}
                onChange={e =>
                  set('display_currency', e.target.value)
                }
              >
                <option>USD</option>
                <option>KHR</option>
              </select>
            </label>


            {/* Exchange Rate */}
            <label>
              KHR per USD (manual rate)

              <input
                type="number"
                min="1"
                max="100000"
                required
                value={draft.khr_per_usd}
                onChange={e =>
                  set('khr_per_usd', e.target.value)
                }
              />
            </label>


            {/* Save Button */}
            <button
              className="btn btn-primary"
              disabled={busy}
            >
              {busy
                ? 'Saving…'
                : 'Save business settings'}
            </button>

          </fieldset>
        </form>
      )}


      {/* Success or Error Message */}
      {message && (
        <p role="status">
          {message}
        </p>
      )}

    </section>
  );
}