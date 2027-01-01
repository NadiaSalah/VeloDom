(function () {
  // Only report failure while the non-interactive shell is still present.
  function atlasShellFailure() {
    var status = document.querySelector('#atlas-shell [role="status"]');
    if (status) status.textContent = 'Atlas Market could not start. Reload the page to try again.';
  }
  addEventListener('error', function(event) {
    if (event.error || event.target instanceof HTMLScriptElement) atlasShellFailure();
  }, true);
  addEventListener('unhandledrejection', atlasShellFailure);
})();
