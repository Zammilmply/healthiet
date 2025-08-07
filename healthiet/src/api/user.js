export async function uploadProfilePhoto(formData) {
  return fetch('/api/user/photo', {
    method: 'POST',
    body: formData,
    credentials: 'include'
  }).then(res => res.json());
}