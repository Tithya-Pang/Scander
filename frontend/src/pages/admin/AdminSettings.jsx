import PasswordSettings from '../../components/common/PasswordSettings';
import BusinessSettings from '../../components/admin/BusinessSettings';
import StaffManagement from '../../components/admin/StaffManagement';

import { useEffect, useState } from 'react';
import Icon from '../../components/common/Icon';

import {
  fetchStaffProfile,
  saveStaffProfile
} from '../../services/authService';

import {
  fetchRestaurantSettings,
  saveRestaurantSettings
} from '../../services/adminSettingsService';

const STORAGE_KEY = 'scander.admin.settings.v1';

const defaultSettings = {
  restaurantName: 'Gather Grounds',
  email: 'contact@gathergrounds.com',
  phone: '',
  address: '',
  theme: 'light'
};

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      return { ...defaultSettings, theme: ['light', 'dark', 'auto'].includes(saved.theme) ? saved.theme : 'light' };
    }
  } catch {
    // Use defaults when browser storage is unavailable.
  }

  return { ...defaultSettings };
}

function SettingsSection({ icon, title, description, children }) {
  return (
    <section className="card a-settings-section">
      <header className="a-settings-section-head">
        <span className="a-settings-section-icon">
          <Icon name={icon} size={22} />
        </span>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

export default function AdminSettings() {
  const [saved, setSaved] = useState(loadSettings);
  const [draft, setDraft] = useState(saved);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState('');
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  useEffect(() => {
  async function loadRestaurantSettings() {
    try {
      setLoading(true);
      setLoadError(false);

      const restaurant = await fetchRestaurantSettings();

      const settings = {
        ...loadSettings(),
        restaurantName: restaurant.name ?? '',
        email: restaurant.email ?? '',
        phone: restaurant.phone ?? '',
        address: restaurant.address ?? ''
      };

      setSaved(settings);
      setDraft(settings);
    } catch (error) {
      setLoadError(true);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  loadRestaurantSettings();
}, []);

useEffect(() => {
  async function loadProfile() {
    try {
      setProfileLoading(true);

      const user = await fetchStaffProfile();

      setProfile(user);
      setFullName(user.full_name ?? '');
    } catch (error) {
      setProfileMessage(
        error.message || 'Failed to load profile.'
      );
    } finally {
      setProfileLoading(false);
    }
  }

  loadProfile();
}, []);

async function handleProfileSave() {
  if (profileLoading || profileSaving || !profile) return;

  if (!fullName.trim()) {
    setProfileMessage('Full name is required.');
    return;
  }

  try {
    setProfileSaving(true);
    setProfileMessage('');

    const updated = await saveStaffProfile(fullName.trim());

    setProfile(updated);
    setFullName(updated.full_name);

    setProfileMessage('Profile updated successfully.');
  } catch (error) {
    setProfileMessage(
      error.message || 'Failed to update profile.'
    );
  } finally {
    setProfileSaving(false);
  }
}

  function updateField(name, value) {
    if (loading || saving || loadError) return;

    setDraft(previous => ({
      ...previous,
      [name]: value
    }));
    setMessage('');
  }

  async function handleSave(event) {
  event.preventDefault();

  if (loading || saving || loadError) return;

  const cleaned = {
    ...draft,
    restaurantName: draft.restaurantName.trim(),
    email: draft.email.trim(),
    phone: draft.phone.trim(),
    address: draft.address.trim()
  };

  if (!cleaned.restaurantName) {
    setMessage('Restaurant name is required.');
    return;
  }

  try {
    setSaving(true);
    setMessage('');

    const restaurant = await saveRestaurantSettings({
      name: cleaned.restaurantName,
      email: cleaned.email || null,
      phone: cleaned.phone || null,
      address: cleaned.address || null
    });

    const updated = {
      ...cleaned,
      restaurantName: restaurant.name ?? '',
      email: restaurant.email ?? '',
      phone: restaurant.phone ?? '',
      address: restaurant.address ?? ''
    };

    setSaved(updated);
    setDraft(updated);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          theme: updated.theme
        })
      );
    } catch {
      setMessage('Restaurant saved, but display preferences could not be saved.');
      return;
    }

    window.dispatchEvent(new Event('admin-preferences-updated'));
    setMessage('Settings saved successfully.');
  } catch (error) {
    setMessage(error.message || 'Failed to save settings.');
  } finally {
    setSaving(false);
  }
}

  function discardChanges() {
    setDraft({ ...saved });
    setMessage('');
  }

  useEffect(() => {
    document.title = 'Admin Settings | Gather Grounds';

    return () => {
      document.title = 'Gather Grounds';
    };
  }, []);

  return (
    <section className="a-settings-page">
      <header className="a-settings-heading">
        <div>
          <span className="eyebrow">WORKSPACE PREFERENCES</span>
          <h1>Settings</h1>
          <p>Manage restaurant information and Admin display preferences.</p>
        </div>

        <span className="a-settings-demo">
          <Icon name="file" size={16} />
          {loading
            ? 'Loading settings...'
            : loadError
              ? 'Connection failed'
              : 'Connected to database'}
        </span>
      </header>

      <form onSubmit={handleSave} className="a-settings-form">
        <SettingsSection
          icon="coffee"
          title="Restaurant Profile"
          description="Basic business information for your restaurant."
        >
          <div className="a-settings-fields">
            <label>
              Restaurant Name
              <input
                type="text"
                value={draft.restaurantName}
                onChange={event =>
                  updateField('restaurantName', event.target.value)
                }
                maxLength={100}
                required
              />
            </label>

            <label>
              Contact Email
              <input
                type="email"
                value={draft.email}
                onChange={event =>
                  updateField('email', event.target.value)
                }
                placeholder="restaurant@example.com"
                maxLength={150}
              />
            </label>

            <label>
              Phone Number
              <input
                type="tel"
                value={draft.phone}
                onChange={event =>
                  updateField('phone', event.target.value)
                }
                placeholder="+855 ..."
                maxLength={30}
              />
            </label>



            <label className="a-settings-full">
              Restaurant Address
              <textarea
                value={draft.address}
                onChange={event =>
                  updateField('address', event.target.value)
                }
                placeholder="Street, city, country..."
                rows={3}
                maxLength={300}
              />
            </label>
          </div>

          <p className="a-settings-note">
            Restaurant information is saved to the database.
            The restaurant name and selected contact details are reflected
            on the public website. Currency and tax are managed in Business settings.
          </p>
        </SettingsSection>

        <SettingsSection
          icon="palette"
          title="Display Appearance"
          description="Adjust the screen theme for your workspace."
        >
          <div className="a-theme-block">
            <h3>Theme Mode</h3>
            <p>Switch between light or dark theme. Auto follows the device setting.</p>
            <div className="a-theme-segmented" role="group" aria-label="Theme mode">
              {[
                ['light', 'sun', 'Light'],
                ['dark', 'moon', 'Dark'],
                ['auto', 'monitor', 'Auto']
              ].map(([value, icon, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={draft.theme === value}
                  className={draft.theme === value ? 'active' : ''}
                  disabled={loading || saving || loadError}
                  onClick={() => updateField('theme', value)}
                >
                  <Icon name={icon} size={18} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </SettingsSection>

        <SettingsSection
          icon="user"
          title="Administrator Account"
          description="Manage your personal account information."
        >
          <div className="a-settings-account">
            <span className="a-settings-avatar">
              <Icon name="user" size={24} />
            </span>

            <div>
              <strong>
                {profileLoading
                  ? 'Loading profile...'
                  : profile?.full_name || 'Administrator'}
              </strong>

              <p>Role: {profile?.role || 'Unavailable'}</p>
            </div>

            <span className="a-settings-account-badge">
              {profileLoading
                ? 'Loading'
                : profile
                  ? 'Active account'
                  : 'Unavailable'}
            </span>
          </div>

          <div className="a-settings-fields">
            <label>
              Full Name
              <input
                type="text"
                value={fullName}
                onChange={event => {
                  setFullName(event.target.value);
                  setProfileMessage('');
                }}
                disabled={
                  profileLoading || profileSaving || !profile
                }
                maxLength={100}
              />
            </label>

            <label>
              Login Email
              <input
                type="email"
                value={profile?.email || ''}
                readOnly
              />
            </label>

            <label>
              Account Role
              <input
                type="text"
                value={profile?.role || ''}
                readOnly
              />
            </label>
          </div>

          <p className="a-settings-note">
            You can update your full name. Your login email
            and account role cannot be changed here.
          </p>

          <div className="a-settings-buttons">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleProfileSave}
              disabled={
                profileLoading ||
                profileSaving ||
                !profile ||
                !fullName.trim() ||
                fullName.trim() === profile?.full_name
              }
            >
              <Icon name="check" size={18} />
              {profileSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>

          {profileMessage && (
            <p className="a-settings-note" role="status">
              {profileMessage}
            </p>
          )}
        </SettingsSection>

        <footer className="a-settings-save-bar">
          <div className="a-settings-save-message" role="status">
            <Icon
              name={dirty ? 'alert' : 'checkCircle'}
              size={19}
            />
            <span>
              {message || (
                dirty
                  ? 'You have unsaved changes.'
                  : 'All changes saved or using defaults.'
              )}
            </span>
          </div>

          <div className="a-settings-buttons">
            <button
              type="button"
              className="btn btn-outline"
              disabled={!dirty || loading || saving || loadError}
              onClick={discardChanges}
            >
              Discard
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={!dirty || loading || saving || loadError}
            >
              <Icon name="check" size={18} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </footer>
      </form>
      <BusinessSettings />
      <StaffManagement />
      <PasswordSettings />
    </section>
  );
}
