import React, { useState } from 'react';

function Profile({ user, onPhotoUpload }) {
  const [photo, setPhoto] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const handlePhotoUpload = async (e) => {
    e.preventDefault();
    setError(null);
    if (!photo) {
      setError('Please select a photo to upload.');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('photo', photo);
      await onPhotoUpload(formData);
      setPhoto(null);
    } catch (err) {
      setError('Failed to upload photo.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <h1>User Profile</h1>
      <div>
        <img
          src={user.profilePhotoUrl || '/default-profile.png'}
          alt="Profile"
          width={100}
          height={100}
        />
      </div>
      <form onSubmit={handlePhotoUpload}>
        <input
          type="file"
          accept="image/*"
          onChange={e => setPhoto(e.target.files[0])}
        />
        <button type="submit" disabled={uploading}>
          {uploading ? 'Uploading...' : 'Upload Photo'}
        </button>
      </form>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      {/* ...existing code for user details... */}
    </div>
  );
}

export default Profile;