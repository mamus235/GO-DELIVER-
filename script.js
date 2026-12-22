 
document.addEventListener("DOMContentLoaded", function () {
  const estimate = document.getElementById("estimate");
  const bookingForm = document.getElementById("bookingForm");

  if (!bookingForm || !estimate) {
    alert("Booking form not found. Please refresh the website.");
    return;
  }

  if (!window.supabase) {
    estimate.textContent =
      "Connection library failed to load. Please refresh and try again.";
    return;
  }

  const SUPABASE_URL = "https://rtpdfjtxvhkubnqujtrz.supabase.co";
  const SUPABASE_KEY = "sb_publishable_4hrMWJo8wnDVr60Us8xpJQ_ks5HR0tP";

  const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );

  const submitButton = bookingForm.querySelector("button[type='submit']");

  bookingForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const pickup = document.getElementById("pickup").value.trim();
    const destination = document.getElementById("destination").value.trim();
    const packageType = document.getElementById("packageType").value;
    const phone = document.getElementById("phone").value.trim();

    if (!pickup || !destination || !phone) {
      estimate.textContent = "Please fill in all booking details.";
      return;
    }

    let price = 2000;

    if (packageType === "Document") price = 2000;
    if (packageType === "Small parcel") price = 2500;
    if (packageType === "Medium parcel") price = 3500;
    if (packageType === "Food / groceries") price = 3000;

    submitButton.disabled = true;
    submitButton.textContent = "Submitting booking...";
    estimate.textContent = "Please wait. Sending your booking request...";

    try {
      const { error } = await db
        .from("delivery_bookings")
        .insert({
          pickup_address: pickup,
          destination_address: destination,
          package_type: packageType,
          customer_phone: phone,
          estimated_price: price,
          status: "Pending"
        });

      if (error) {
        console.error("Supabase booking error:", error);
        estimate.textContent =
          "Booking failed: " + error.message;
        return;
      }

      estimate.textContent =
        "Booking successful! Your delivery request has been received. Estimated price: ₦" +
        price.toLocaleString("en-NG") +
        ". Status: Pending confirmation.";

      bookingForm.reset();

    } catch (err) {
      console.error("Unexpected error:", err);

      estimate.textContent =
        "Connection error. Please check your internet and try again.";

    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Book Delivery →";
    }
  });
});
