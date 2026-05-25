import { useEffect, useState, type FormEvent } from 'react';
import { updateProfile } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Mail, Phone, Save, UserRound } from 'lucide-react';
import { auth, db } from '../services/firebase';

interface ProfileForm {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
}

const emptyProfile: ProfileForm = {
  firstName: '',
  lastName: '',
  phoneNumber: '',
  email: ''
};

const splitDisplayName = (displayName?: string | null) => {
  const parts = displayName?.trim().split(/\s+/).filter(Boolean) ?? [];
  return {
    firstName: parts[0] ?? '',
    lastName: parts.slice(1).join(' ')
  };
};

const Profile = () => {
  const [profile, setProfile] = useState<ProfileForm>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        const profileSnapshot = await getDoc(userRef);

        if (profileSnapshot.exists()) {
          const data = profileSnapshot.data();
          setProfile({
            firstName: String(data.firstName ?? ''),
            lastName: String(data.lastName ?? ''),
            phoneNumber: String(data.phoneNumber ?? ''),
            email: String(data.email ?? user.email ?? '')
          });
        } else {
          const fallbackName = splitDisplayName(user.displayName);
          setProfile({
            firstName: fallbackName.firstName,
            lastName: fallbackName.lastName,
            phoneNumber: '',
            email: user.email ?? ''
          });
        }
      } catch (err) {
        console.error('Error loading profile:', err);
        setError('Unable to load profile details.');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');

    const user = auth.currentUser;
    if (!user) {
      setError('Please log in to update your profile.');
      return;
    }

    const firstName = profile.firstName.trim();
    const lastName = profile.lastName.trim();
    const phoneNumber = profile.phoneNumber.trim();

    if (!firstName || !lastName || !phoneNumber) {
      setError('First name, last name, and phone number are required.');
      return;
    }

    const displayName = `${firstName} ${lastName}`;
    setSaving(true);

    try {
      await updateProfile(user, { displayName });
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        firstName,
        lastName,
        displayName,
        phoneNumber,
        email: user.email ?? profile.email,
        updatedAt: serverTimestamp(),
        role: 'user'
      }, { merge: true });

      setProfile(prev => ({
        ...prev,
        firstName,
        lastName,
        phoneNumber,
        email: user.email ?? prev.email
      }));
      setMessage('Profile updated successfully.');
    } catch (err) {
      console.error('Error saving profile:', err);
      setError('Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '24px', fontSize: '1.8rem', color: 'var(--color-blue)' }}>Profile</h1>

      <div className="glass-panel" style={{ padding: '32px', maxWidth: '760px' }}>
        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading profile...</div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '28px' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#dbeafe', color: 'var(--color-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <UserRound size={28} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.2rem', marginBottom: '4px' }}>{profile.firstName || profile.lastName ? `${profile.firstName} ${profile.lastName}` : 'Account Profile'}</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{profile.email}</p>
              </div>
            </div>

            {error && (
              <div style={{ background: '#fee2e2', color: '#991b1b', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '0.85rem' }}>
                {error}
              </div>
            )}

            {message && (
              <div style={{ background: '#d1fae5', color: '#065f46', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '0.85rem' }}>
                {message}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '24px' }}>
              <div>
                <label htmlFor="profileFirstName">First Name</label>
                <input
                  id="profileFirstName"
                  type="text"
                  className="input-field"
                  value={profile.firstName}
                  onChange={(e) => setProfile(prev => ({ ...prev, firstName: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label htmlFor="profileLastName">Last Name</label>
                <input
                  id="profileLastName"
                  type="text"
                  className="input-field"
                  value={profile.lastName}
                  onChange={(e) => setProfile(prev => ({ ...prev, lastName: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label htmlFor="profilePhoneNumber">Phone Number</label>
                <div style={{ position: 'relative' }}>
                  <Phone size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input
                    id="profilePhoneNumber"
                    type="tel"
                    className="input-field"
                    value={profile.phoneNumber}
                    onChange={(e) => setProfile(prev => ({ ...prev, phoneNumber: e.target.value }))}
                    required
                    style={{ paddingLeft: '40px' }}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="profileEmail">Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input
                    id="profileEmail"
                    type="email"
                    className="input-field"
                    value={profile.email}
                    disabled
                    style={{ paddingLeft: '40px', background: '#f8fafc' }}
                  />
                </div>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={18} />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Profile;
