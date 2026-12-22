 
document.addEventListener("DOMContentLoaded", function () {
  const SUPABASE_URL = "https://rtpdfjtxvhkubnqujtrz.supabase.co";
  const SUPABASE_KEY = "sb_publishable_4hrMWJo8wnDVr60Us8xpJQ_ks5HR0tP";

  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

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

    estimate.textContent = "Submitting booking...";

     
const bookingReference =
  "GD-" +
  new Date().toISOString().slice(2, 10).replace(/-/g, "") +
  "-" +
  Math.random().toString(36).substring(2, 6).toUpperCase();

const { error } = await db.from("delivery_bookings").insert({
  booking_reference: bookingReference,
  pickup_address: pickup,
  destination_address: destination,
  package_type: packageType,
  customer_phone: phone,
  estimated_price: price,
  status: "Pending"
});

if (error) {
  estimate.textContent = "Booking failed: " + error.message;
  return;
}

estimate.textContent =
  "Booking successful! Your reference is " +
  bookingReference +
  ". Save it to track your delivery.";

bookingForm.reset();
</escape>
insert({
      pickup_address: pickup,
      destination_address: destination,
      package_type: packageType,
      customer_phone: phone,
      estimated_price: price,
      status: "Pending"
    });

    if (error) {
      estimate.textContent = "Booking failed: " + error.message;
      return;
    }

    estimate.textContent =
      "Booking received! Estimated fee: ₦" +
      price.toLocaleString("en-NG") +
      ". Status: Pending confirmation.";

    bookingForm.reset();
  });

  const adminLogin = document.getElementById("adminLogin");
  const adminDashboard = document.getElementById("adminDashboard");
  const adminMessage = document.getElementById("adminMessage");
  const ordersList = document.getElementById("ordersList");

  document.getElementById("adminLoginBtn").onclick = async function () {
    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;

    adminMessage.textContent = "Signing in...";

    const { error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      adminMessage.textContent = "Login failed: " + error.message;
      return;
    }

    adminMessage.textContent = "Login successful.";
    adminLogin.style.display = "none";
    adminDashboard.style.display = "block";

    await loadOrders();
  };

  async function loadOrders() {
    ordersList.textContent = "Loading orders...";

    const { data, error } = await db
      .from("delivery_bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      ordersList.textContent = "Could not load bookings: " + error.message;
      return;
    }

    ordersList.innerHTML = "";

    if (!data.length) {
      ordersList.textContent = "No bookings found.";
      return;
    }

    data.forEach(order => {
      const card = document.createElement("article");
      card.className = "admin-order";

      const title = document.createElement("h3");
      title.textContent = "Delivery " + order.id.slice(0, 8);

      const details = document.createElement("p");
      details.textContent =
        "Pickup: " + order.pickup_address +
        " | Destination: " + order.destination_address +
        " | Phone: " + order.customer_phone +
        " | Package: " + order.package_type +
        " | Fee: ₦" + order.estimated_price;

      const status = document.createElement("p");
      status.textContent = "Current status: " + order.status;

      const select = document.createElement("select");

      ["Pending", "Accepted", "Picked Up", "Delivered", "Cancelled"]
        .forEach(value => {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = value;

          if (value === order.status) {
            option.selected = true;
          }

          select.appendChild(option);
        });

      const updateButton = document.createElement("button");
      updateButton.className = "button";
      updateButton.textContent = "Update Status";

      updateButton.onclick = async function () {
        const { error } = await db
          .from("delivery_bookings")
          .update({ status: select.value })
          .eq("id", order.id);

        if (error) {
          alert("Update failed: " + error.message);
          return;
        }

        alert("Order status updated!");
        await loadOrders();
      };

      card.append(title, details, status, select, updateButton);
      ordersList.appendChild(card);
    });
  }

  document.getElementById("refreshOrders").onclick = loadOrders;

  document.getElementById("adminLogout").onclick = async function () {
    await db.auth.signOut();
    adminDashboard.style.display = "none";
    adminLogin.style.display = "block";
    ordersList.innerHTML = "";
  };
});

  document.getElementById("trackBtn").onclick = async function () {
    const orderId = document.getElementById("trackOrderId").value.trim();
    const phone = document.getElementById("trackPhone").value.trim();
    const result = document.getElementById("trackResult");

    if (!orderId || !phone) {
      result.textContent = "Please enter your order ID and phone number.";
      return;
    }

    result.textContent = "Checking your delivery...";

    const { data, error } = await db.rpc("track_delivery", {
      p_order_id: orderId,
      p_customer_phone: phone
    });

    if (error) {
      result.textContent = "Tracking error: " + error.message;
      return;
    }

    if (!data || data.length === 0) {
      result.textContent = "Order not found. Check your order ID and phone number.";
      return;
    }

    const order = data[0];

    result.textContent =
      "Order status: " + order.delivery_status +
      " | Pickup: " + order.pickup_address +
      " | Destination: " + order.destination_address +
      " | Package: " + order.package_type +
      " | Estimated fee: ₦" + order.estimated_price;
  };
