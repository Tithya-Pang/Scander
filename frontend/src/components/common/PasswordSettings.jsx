import Icon from './Icon';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { changeStaffPassword } from '../../services/authService';
import { clearStaffSession } from '../../services/authSession';


export default function PasswordSettings({ kitchen = false }) {

  // Password state variables
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');

  // Loading and message states
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const navigate = useNavigate();
  const [revocationWarning, setRevocationWarning] = useState(false);
  const warningRef = useRef(null);

  useEffect(() => {
    if (revocationWarning && !warningRef.current?.open) {
      warningRef.current?.showModal();
    }
  }, [revocationWarning]);

  function finishLogout() {
    clearStaffSession();
    navigate('/login', { replace: true });
  }


  // Change staff password
  async function save() {

    if (busy || revocationWarning) return;

    // Validate the new password
    if (
      next !== confirm ||
      next.length < 12 ||
      next === current
    ) {
      setMessage(
        'Enter matching new passwords of at least 12 characters, different from the current password.'
      );

      return;
    }

    setBusy(true);
    setMessage('');

    try {

      // Send password change request to the backend
      const result = await changeStaffPassword(
        current,
        next
      );


      // Warn if server session revocation fails
      if (!result.sessions_revoked && !kitchen) {
        setRevocationWarning(true);
        return;
      }
      if (!result.sessions_revoked) {
        window.alert(
          'Password changed, but server session revocation could not be confirmed.'
        );
      }

      // Redirect to the login page
      finishLogout();

    } catch (e) {

      setMessage(e.message);

    } finally {

      setBusy(false);

      // Clear password fields
      setCurrent('');
      setNext('');
      setConfirm('');
    }
  }


  // Change password interface
  return (
    <section
      className={
        kitchen
          ? 'k-card k-settings-section'
          : 'card a-settings-section'
      }
    >

      {!kitchen && (
        <dialog ref={warningRef} className="a-menu-delete-dialog"
          aria-labelledby="password-warning-title"
          onCancel={event => { event.preventDefault(); finishLogout(); }}>
          <h2 id="password-warning-title">Password changed</h2>
          <p>Your password was changed, but server session revocation could not be confirmed. Please sign in again.</p>
          <div className="a-menu-delete-actions">
            <button type="button" className="a-menu-delete-cancel" onClick={finishLogout}>Sign in again</button>
          </div>
        </dialog>
      )}
      {kitchen ? (
        <>
          <h2>Change Password</h2>
    
          <p>
            Verify your current password.
            You will need to sign in again after changing it.
          </p>
        </>
      ) : (
        <header className="a-settings-section-head">
          <span className="a-settings-section-icon">
            <Icon name="lock" size={22} />
          </span>
          <div>
            <h2>Change Password</h2>
            <p>Verify your current password. You will need to sign in again after changing it.</p>
          </div>
        </header>
      )}


      <div className="sc-settings-fields">

        {/* Current Password */}
        <label>
          Current password

          <input
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={e =>
              setCurrent(e.target.value)
            }
            disabled={busy}
          />

        </label>


        {/* New Password */}
        <label>
          New password

          <input
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={e =>
              setNext(e.target.value)
            }
            maxLength={128}
            disabled={busy}
          />

        </label>


        {/* Confirm New Password */}
        <label>
          Confirm new password

          <input
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={e =>
              setConfirm(e.target.value)
            }
            maxLength={128}
            disabled={busy}
          />

        </label>


        {/* Change Password Button */}
        <button
          type="button"
          className={
            kitchen
              ? 'k-btn k-btn-primary'
              : 'btn btn-primary'
          }
          onClick={save}
          disabled={
            busy ||
            !current ||
            !next ||
            !confirm
          }
        >
          {busy
            ? 'Changing…'
            : 'Change Password'}
        </button>


        {/* Success or Error Message */}
        {message && (
          <p role="status">
            {message}
          </p>
        )}

      </div>

    </section>
  );
}