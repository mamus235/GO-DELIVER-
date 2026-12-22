 
const SUPABASE_URL = "https://rtpdfjtxvhkubnqujtrz.supabase.co";
const SUPABASE_KEY = "sb_publishable_4hrMWJo8wnDVr60Us8xpJQ_ks5HR0tP";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const bookingForm = document.getElementById("bookingForm");
const estimate = document.getElementById("estimate");

bookingForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const pickup = document.getElementById("pickup").value.trim();
  const destination = document.getElementById("destination").value.trim();
  const packageType = document.getElementById("packageType").value;
  const phone = document.getElementById("phone").value.trim();

  if (!pickup || !destination || !phone) {
    estimate.textContent = "Please complete all fields.";
    return;
  }

  let price = 2000;

  if (packageType === "Small parcel") price = 2500;
  if (packageType === "Medium parcel") price = 3500;
  if (packageType === "Food / groceries") price = 3000;

  estimate.textContent = "Submitting your booking...";

  const { error } = await db
    .from("delivery_bookings")
    .insert([{
      pickup_address: pickup,
      destination_address: destination,
      package_type: packageType,
      customer_phone: phone,
      estimated_price: price,
      status: "Pending"
    }]);

  if (error) {
    console.error(error);
    estimate.textContent = "Booking failed: " + error.message;
    return;
  }

  estimate.textContent =
    "Booking submitted successfully! Your request is pending confirmation.";

  bookingForm.reset();
});
