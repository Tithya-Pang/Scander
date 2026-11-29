import Icon from '../common/Icon';
import { useEffect, useState } from 'react';

import {
  listStaff,
  createStaff,
  updateStaff
} from '../../services/businessSettingsService';


// Default values for new staff accounts
const blank = {
  full_name: '',
  email: '',
  password: ''
};


export default function StaffManagement() {

  // State variables
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [loaded, setLoaded] = useState(false);


  // Retrieve existing staff accounts
  useEffect(() => {
    listStaff()
      .then(r => {
        setRows(r);
        setLoaded(true);
      })
      .catch(e => setMessage(e.message));
  }, []);


  // Execute a staff management action
  async function run(action) {
    if (busy) return;

    setBusy(true);
    setMessage('');

    try {
      await action();

      setMessage('Staff account saved.');

    } catch (e) {
      setMessage(e.message);

    } finally {
      setBusy(false);
    }
  }


  // Create a new kitchen staff account
  function create(e) {
    e.preventDefault();

    run(async () => {
      const row = await createStaff(draft);

      setRows(r => [...r, row]);

      setDraft(blank);
    });
  }


  // Edit an existing staff member
  function edit(id, key, value) {
    setRows(r =>
      r.map(row =>
        row.staff_id === id
          ? { ...row, [key]: value }
          : row
      )
    );
  }


  // Save updated staff information
  function save(row) {
    run(async () => {
      const updated = await updateStaff(
        row.staff_id,
        {
          full_name: row.full_name,
          is_active: row.is_active
        }
      );

      setRows(r =>
        r.map(x =>
          x.staff_id === row.staff_id
            ? updated
            : x
        )
      );
    });
  }


  // Staff management interface
  return (
    <section className="card a-settings-section">

      <header className="a-settings-section-head">
        <span className="a-settings-section-icon">
          <Icon name="user" size={22} />
        </span>
        <div>
          <h2>Staff Management</h2>
          <p>Create and manage kitchen accounts for this restaurant. Administrator accounts are protected from changes here.</p>
        </div>
      </header>


      {loaded && (
        <>

          {/* Create Staff Account Form */}
          <form
            className="sc-settings-fields"
            onSubmit={create}
          >
            <fieldset disabled={busy}>

              {/* Full Name */}
              <label>
                Full name

                <input
                  required
                  maxLength={100}
                  value={draft.full_name}
                  onChange={e =>
                    setDraft({
                      ...draft,
                      full_name: e.target.value
                    })
                  }
                />
              </label>


              {/* Login Email */}
              <label>
                Login email

                <input
                  required
                  type="email"
                  value={draft.email}
                  onChange={e =>
                    setDraft({
                      ...draft,
                      email: e.target.value
                    })
                  }
                />
              </label>


              {/* Initial Password */}
              <label>
                Initial password

                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  value={draft.password}
                  onChange={e =>
                    setDraft({
                      ...draft,
                      password: e.target.value
                    })
                  }
                />
              </label>


              {/* Create Account Button */}
              <button className="btn btn-primary">
                Create kitchen account
              </button>

            </fieldset>
          </form>


          {/* Existing Staff Accounts */}
          <div className="sc-settings-fields">

            {rows.map(row => (

              <div
                key={row.staff_id}
                className="sc-staff-row"
              >

                {/* Staff Name */}
                <label>
                  Name

                  <input
                    value={row.full_name}
                    maxLength={100}
                    disabled={
                      busy ||
                      row.role !== 'KITCHEN_STAFF'
                    }
                    onChange={e =>
                      edit(
                        row.staff_id,
                        'full_name',
                        e.target.value
                      )
                    }
                  />
                </label>


                {/* Staff Role */}
                <span>
                  {row.role}
                </span>


                {/* Account Active Status */}
                <label>

                  <input
                    type="checkbox"
                    checked={row.is_active}
                    disabled={
                      busy ||
                      row.role !== 'KITCHEN_STAFF'
                    }
                    onChange={e =>
                      edit(
                        row.staff_id,
                        'is_active',
                        e.target.checked
                      )
                    }
                  />

                  Active

                </label>


                {/* Save Staff Button */}
                {row.role === 'KITCHEN_STAFF' && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={busy}
                    onClick={() => save(row)}
                  >
                    Save staff
                  </button>
                )}

              </div>

            ))}

          </div>

        </>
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