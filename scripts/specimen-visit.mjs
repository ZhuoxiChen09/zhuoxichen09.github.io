// Keep the original reveal and scan on a fresh profile. A choice made by
// the test itself must survive reload (notably Character's first-paint check).
export function specimenVisit() {
  sessionStorage.setItem('forward-pass','seen');
  if (localStorage.getItem('portrait-model')===null)
    localStorage.setItem('portrait-model','specimen');
}
