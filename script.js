const bookingForm = document.getElementById('bookingForm');
const estimate = document.getElementById('estimate');

bookingForm.addEventListener('submit', function (event) {
  event.preventDefault();

  const pickup = document.getElementById('pickup').value.trim();
  const destination = document.getElementById('destination').value.trim();
  const packageType = document.getElementById('packageType').value;
  const phone = document.getElementById('phone').value.trim();

  if (!pickup || !destination || !phone) {
    estimate.textContent = 'Please complete all fields to continue.';
    return;
  }

  // Demo-only estimate. Real pricing should use distance, city, rider rates,
  // package dimensions, and a connected maps/pricing service.
  const demoPrice = packageType === 'Document' ? 2000 :
                   packageType === 'Small parcel' ? 2500 :
                   packageType === 'Medium parcel' ? 3500 : 3000;

  estimate.textContent = `Demo estimate: ₦${demoPrice.toLocaleString()} — ${pickup} to ${destination}. Live booking is not yet enabled.`;
});
