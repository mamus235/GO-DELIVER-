 
/* =========================================
   GO DELIVER - COMPLETE FRONTEND SCRIPT
   Booking + Tracking + Admin + Rider System
========================================= */

const SUPABASE_URL = "https://rtpdfjtxvhkubnqujtrz.supabase.co";
const SUPABASE_KEY = "sb_publishable_4hrMWJo8wnDVr60Us8xpJQ_ks5HR0tP";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const bookingForm = document.getElementById("bookingForm");
const estimate = document.getElementById("estimate");

// Safe HTML display
function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[c]);
}

// Generate booking reference
function generateReference() {
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return "GD-" + date + "-" + random;
}

/* =========================================
   CUSTOMER BOOKING
========================================= */

if (bookingForm && estimate) {
  bookingForm.addEventListener("submit", async function(event) {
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

    const bookingReference = generateReference();

    estimate.textContent = "Submitting your booking...";

    const { error } = await db.from("delivery_bookings").insert([{
      booking_reference: bookingReference,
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

    estimate.innerHTML = `
      <strong>Booking successful!</strong><br>
      Booking reference: <strong>${safe(bookingReference)}</strong><br>
      Estimated price: ₦${price.toLocaleString()}<br>
      Save your reference to track your delivery.
    `;

    bookingForm.reset();
  });
}

/* =========================================
   ADD TRACKING AND ADMIN SECTIONS
========================================= */

const features = document.querySelector(".features");

if (features && !document.getElementById("trackingSection")) {
  features.insertAdjacentHTML("beforebegin", `
    <section class="section" id="trackingSection">
      <div class="section-heading">
        <p class="eyebrow">DELIVERY UPDATES</p>
        <h2>Track your delivery</h2>
        <p>Enter your booking reference and phone number.</p>
      </div>

      <form id="trackingForm" class="booking-form">
        <label>Booking reference
          <input id="trackReference" required placeholder="GD-YYMMDD-XXXX">
        </label>
        <label>Phone number
          <input id="trackPhone" type="tel" required placeholder="Booking phone number">
        </label>
        <button class="button" type="submit">Track Delivery →</button>
      </form>
      <div id="trackResult" class="estimate" aria-live="polite"></div>
    </section>

    <section class="section" id="adminSection">
      <div class="section-heading">
        <p class="eyebrow">GO DELIVER MANAGEMENT</p>
        <h2>Admin Login</h2>
        <p>Authorized administrators only.</p>
      </div>

      <form id="adminLoginForm" class="booking-form">
        <label>Email
          <input id="adminEmail" type="email" required>
        </label>
        <label>Password
          <input id="adminPassword" type="password" required>
        </label>
        <button class="button" type="submit">Admin Login →</button>
      </form>

      <div id="adminMessage" class="estimate" aria-live="polite"></div>

      <div id="adminDashboard" style="display:none">
        <button id="adminLogout" class="button" type="button">Log Out</button>

        <h2>Delivery Dashboard</h2>
        <div id="dashboardStats"></div>

        <button id="refreshBookings" class="button" type="button">
          Refresh Bookings
        </button>

        <div id="bookingList"></div>

        <hr>
        <h2>Rider Management</h2>

        <form id="riderForm" class="booking-form">
          <label>Rider full name
            <input id="riderName" required>
          </label>
          <label>Phone number
            <input id="riderPhone" type="tel" required>
          </label>
          <label>Vehicle type
            <select id="riderVehicle">
              <option>Motorcycle</option>
              <option>Car</option>
              <option>Van</option>
            </select>
          </label>
          <button class="button" type="submit">Register Rider</button>
        </form>

        <div id="riderMessage" class="estimate"></div>
        <button id="refreshRiders" class="button" type="button">
          Refresh Riders
        </button>
        <div id="riderList"></div>
      </div>
    </section>
  `);
}

/* =========================================
   CUSTOMER TRACKING
========================================= */

const trackingForm = document.getElementById("trackingForm");

if (trackingForm) {
  trackingForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const reference = document.getElementById("trackReference")
      .value.trim().toUpperCase();

    const phone = document.getElementById("trackPhone").value.trim();
    const result = document.getElementById("trackResult");

    result.textContent = "Searching for delivery...";

    const { data, error } = await db.rpc("track_delivery", {
      p_order_reference: reference,
      p_customer_phone: phone
    });

    if (error) {
      console.error(error);
      result.textContent = "Tracking error. Please try again.";
      return;
    }

    if (!data || data.length === 0) {
      result.textContent = "No booking found. Check your reference and phone.";
      return;
    }

    const order = data[0];

    result.innerHTML = `
      <h3>Delivery Details</h3>
      <p><strong>Reference:</strong> ${safe(order.booking_reference)}</p>
      <p><strong>Pickup:</strong> ${safe(order.pickup_address)}</p>
      <p><strong>Destination:</strong> ${safe(order.destination_address)}</p>
      <p><strong>Package:</strong> ${safe(order.package_type)}</p>
      <p><strong>Price:</strong> ₦${Number(order.estimated_price).toLocaleString()}</p>
      <p><strong>Status:</strong> ${safe(order.delivery_status)}</p>
      <p><strong>Date:</strong> ${safe(new Date(order.booking_date).toLocaleString())}</p>
    `;
  });
}

/* =========================================
   ADMIN LOGIN
========================================= */

const adminLoginForm = document.getElementById("adminLoginForm");
const adminMessage = document.getElementById("adminMessage");
const adminDashboard = document.getElementById("adminDashboard");

async function adminLogin() {
  adminDashboard.style.display = "block";
  adminMessage.textContent = "Admin login successful.";

  await loadBookings();
  await loadRiders();
}

if (adminLoginForm) {
  adminLoginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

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

    adminLoginForm.reset();
    await adminLogin();
  });
}

/* =========================================
   ADMIN BOOKING DASHBOARD
========================================= */

async function loadBookings() {
  const list = document.getElementById("bookingList");
  const stats = document.getElementById("dashboardStats");

  if (!list) return;

  list.textContent = "Loading bookings...";

  const { data, error } = await db
    .from("delivery_bookings")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Unable to load bookings: " + error.message;
    return;
  }

  const orders = data || [];

  stats.innerHTML = `
    <p>Total bookings: <strong>${orders.length}</strong></p>
    <p>Pending: <strong>${orders.filter(o => o.status === "Pending").length}</strong></p>
    <p>In transit: <strong>${orders.filter(o => o.status === "In Transit").length}</strong></p>
    <p>Delivered: <strong>${orders.filter(o => o.status === "Delivered").length}</strong></p>
  `;

  if (!orders.length) {
    list.textContent = "No bookings found.";
    return;
  }

  list.innerHTML = orders.map(order => `
    <article style="border:1px solid #ddd;padding:14px;margin:12px 0;border-radius:10px">
      <h3>${safe(order.booking_reference || order.id)}</h3>
      <p>Pickup: ${safe(order.pickup_address)}</p>
      <p>Destination: ${safe(order.destination_address)}</p>
      <p>Package: ${safe(order.package_type)}</p>
      <p>Phone: ${safe(order.customer_phone)}</p>
      <p>Price: ₦${Number(order.estimated_price).toLocaleString()}</p>

      <label>Status
        <select class="statusSelect" data-id="${safe(order.id)}">
          ${["Pending","Confirmed","Picked Up","In Transit","Delivered","Cancelled"].map(status =>
            `<option value="${status}" ${order.status === status ? "selected" : ""}>${status}</option>`
          ).join("")}
        </select>
      </label>

      <button class="button updateStatus" data-id="${safe(order.id)}" type="button">
        Update Status
      </button>
    </article>
  `).join("");

  document.querySelectorAll(".updateStatus").forEach(button => {
    button.addEventListener("click", async function() {
      const id = button.dataset.id;
      const select = document.querySelector(
        `.statusSelect[data-id="${CSS.escape(id)}"]`
      );

      button.disabled = true;
      button.textContent = "Updating...";

      const { error } = await db
        .from("delivery_bookings")
        .update({ status: select.value })
        .eq("id", id);

      if (error) {
        alert("Status update failed: " + error.message);
      } else {
        alert("Status updated successfully.");
        await loadBookings();
      }

      button.disabled = false;
      button.textContent = "Update Status";
    });
  });
}

/* =========================================
   RIDER REGISTRATION AND MANAGEMENT
========================================= */

async function loadRiders() {
  const list = document.getElementById("riderList");
  if (!list) return;

  list.textContent = "Loading riders...";

  const { data, error } = await db
    .from("delivery_riders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Unable to load riders: " + error.message;
    return;
  }

  const riders = data || [];

  if (!riders.length) {
    list.textContent = "No riders registered yet.";
    return;
  }

  list.innerHTML = riders.map(rider => `
    <article style="border:1px solid #ddd;padding:14px;margin:12px 0;border-radius:10px">
      <h3>${safe(rider.full_name)}</h3>
      <p>Phone: ${safe(rider.phone)}</p>
      <p>Vehicle: ${safe(rider.vehicle_type)}</p>
      <p>Status: ${safe(rider.status)}</p>
      <button class="riderStatusBtn" data-id="${safe(rider.id)}" data-status="${safe(rider.status)}">
        ${rider.status === "Available" ? "Mark Busy" : "Mark Available"}
      </button>
    </article>
  `).join("");

  document.querySelectorAll(".riderStatusBtn").forEach(button => {
    button.addEventListener("click", async function() {
      const newStatus = button.dataset.status === "Available" ? "Busy" : "Available";

      const { error } = await db
        .from("delivery_riders")
        .update({ status: newStatus })
        .eq("id", button.dataset.id);

      if (error) {
        alert("Rider update failed: " + error.message);
        return;
      }

      await loadRiders();
    });
  });
}

const riderForm = document.getElementById("riderForm");

if (riderForm) {
  riderForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const message = document.getElementById("riderMessage");

    const name = document.getElementById("riderName").value.trim();
    const phone = document.getElementById("riderPhone").value.trim();
    const vehicle = document.getElementById("riderVehicle").value;

    message.textContent = "Registering rider...";

    const { error } = await db.from("delivery_riders").insert([{
      full_name: name,
      phone: phone,
      vehicle_type: vehicle,
      status: "Available"
    }]);

    if (error) {
      message.textContent = "Registration failed: " + error.message;
      return;
    }

    message.textContent = "Rider registered successfully!";
    riderForm.reset();

    await loadRiders();
  });
}

/* =========================================
   ADMIN REFRESH AND LOGOUT
========================================= */

document.getElementById("refreshBookings")
  ?.addEventListener("click", loadBookings);

document.getElementById("refreshRiders")
  ?.addEventListener("click", loadRiders);

document.getElementById("adminLogout")
  ?.addEventListener("click", async function() {
    const { error } = await db.auth.signOut();

    if (error) {
      adminMessage.textContent = error.message;
      return;
    }

/* =====================================
   GO DELIVER RIDER ASSIGNMENT
===================================== */

async function addRiderAssignment() {
  const bookingList = document.getElementById("bookingList");

  if (!bookingList || document.getElementById("assignmentReady")) return;

  const marker = document.createElement("div");
  marker.id = "assignmentReady";
  marker.style.display = "none";
  bookingList.appendChild(marker);

  const { data: riders, error } = await db
    .from("delivery_riders")
    .select("id, full_name, phone, status")
    .order("full_name");

  if (error) {
    console.error("Could not load riders:", error);
    return;
  }

  const orders = document.querySelectorAll("#bookingList article");

  orders.forEach(async (article, index) => {
    const orderId = article.querySelector(".updateStatus")?.dataset.id;

    if (!orderId || article.querySelector(".assignRiderBtn")) return;

    const assignedRider = document.createElement("div");

    assignedRider.innerHTML = `
      <label>Assign rider
        <select class="assignRiderSelect">
          <option value="">Select rider</option>
          ${(riders || []).map(rider => `
            <option value="${safe(rider.id)}">
              ${safe(rider.full_name)} (${safe(rider.status)})
            </option>
          `).join("")}
        </select>
      </label>
      <button type="button" class="button assignRiderBtn">
        Assign Rider
      </button>
      <div class="assignmentMessage"></div>
    `;

    article.appendChild(assignedRider);

    assignedRider.querySelector(".assignRiderBtn").addEventListener("click", async function() {
      const riderId = assignedRider.querySelector(".assignRiderSelect").value;
      const message = assignedRider.querySelector(".assignmentMessage");

      if (!riderId) {
        message.textContent = "Please select a rider.";
        return;
      }

      const rider = riders.find(item => item.id === riderId);

      if (!rider) {
        message.textContent = "Rider not found.";
        return;
      }

      message.textContent = "Assigning rider...";

      const { error } = await db
        .from("delivery_bookings")
        .update({
          assigned_rider_id: rider.id,
          assigned_rider_name: rider.full_name,
          assigned_rider_phone: rider.phone,
          status: "Confirmed"
        })
        .eq("id", orderId);

      if (error) {
        message.textContent = "Assignment failed: " + error.message;
        return;
      }

      await db
        .from("delivery_riders")
        .update({ status: "Busy" })
        .eq("id", rider.id);

      message.textContent = "Rider assigned successfully!";
      await loadBookings();
      await loadRiders();
    });
  });
}

// Automatically add assignment controls after bookings load
const originalLoadBookings = loadBookings;

loadBookings = async function() {
  await originalLoadBookings();
  await addRiderAssignment();
};


    adminDashboard.style.display = "none";
    adminMessage.textContent = "You have logged out.";
  });

// Restore existing admin session
(async function() {
  const { data } = await db.auth.getSession();

  if (data.session && adminDashboard) {
    await adminLogin();
  }
})();

