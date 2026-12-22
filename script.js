 
// =====================================
// GO DELIVER - MAIN APPLICATION SCRIPT
// =====================================

const SUPABASE_URL = "https://rtpdfjtxvhkubnqujtrz.supabase.co";
const SUPABASE_KEY = "sb_publishable_4hrMWJo8wnDVr60Us8xpJQ_ks5HR0tP";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const bookingForm = document.getElementById("bookingForm");
const estimate = document.getElementById("estimate");

// Safe display of database values
function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// Generate a customer booking reference
function generateReference() {
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `GD-${date}-${random}`;
}

// =====================================
// CUSTOMER BOOKING
// =====================================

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

    const { error } = await db
      .from("delivery_bookings")
      .insert([{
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

    estimate.innerHTML =
      `<strong>Booking successful!</strong><br>
      Your booking reference is:
      <strong>${safe(bookingReference)}</strong><br>
      Estimated price: ₦${price.toLocaleString()}<br>
      Save your reference to track your delivery.`;

    bookingForm.reset();
  });
}

// =====================================
// ADD TRACKING AND ADMIN SECTIONS
// =====================================

const featuresSection = document.querySelector(".features");

if (featuresSection && !document.getElementById("trackingSection")) {
  featuresSection.insertAdjacentHTML("beforebegin", `
    <section class="section" id="trackingSection">
      <div class="section-heading">
        <p class="eyebrow">ORDER UPDATES</p>
        <h2>Track your delivery</h2>
        <p>Enter your booking reference and phone number.</p>
      </div>

      <form id="trackingForm" class="booking-form">
        <label>Booking reference
          <input id="trackReference" required placeholder="GD-YYMMDD-XXXX">
        </label>
        <label>Phone number
          <input id="trackPhone" type="tel" required placeholder="Your booking phone number">
        </label>
        <button class="button" type="submit">Track delivery →</button>
      </form>
      <div id="trackResult" class="estimate" aria-live="polite"></div>
    </section>

    <section class="section" id="adminSection">
      <div class="section-heading">
        <p class="eyebrow">GO DELIVER MANAGEMENT</p>
        <h2>Admin dashboard</h2>
        <p>Authorized administrators only.</p>
      </div>

      <form id="adminLoginForm" class="booking-form">
        <label>Admin email
          <input id="adminEmail" type="email" required placeholder="Admin email">
        </label>
        <label>Password
          <input id="adminPassword" type="password" required placeholder="Admin password">
        </label>
        <button class="button" type="submit">Admin login →</button>
      </form>

      <div id="adminMessage" class="estimate" aria-live="polite"></div>
      <div id="adminDashboard" style="display:none">
        <button id="adminLogout" class="button" type="button">Log out</button>
        <h3>Delivery bookings</h3>
        <button id="refreshBookings" class="button" type="button">Refresh bookings</button>
        <div id="bookingList"></div>
      </div>
    </section>
  `);
}

// =====================================
// CUSTOMER ORDER TRACKING
// =====================================

const trackingForm = document.getElementById("trackingForm");

if (trackingForm) {
  trackingForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const reference = document.getElementById("trackReference").value.trim().toUpperCase();
    const phone = document.getElementById("trackPhone").value.trim();
    const result = document.getElementById("trackResult");

    result.textContent = "Searching for your delivery...";

    const { data, error } = await db.rpc("track_delivery", {
      p_order_reference: reference,
      p_customer_phone: phone
    });

    if (error) {
      console.error(error);
      result.textContent = "Tracking failed. Please try again.";
      return;
    }

    if (!data || data.length === 0) {
      result.textContent = "No matching booking found. Check your reference and phone number.";
      return;
    }

    const order = data[0];

    result.innerHTML = `
      <h3>Delivery information</h3>
      <p><strong>Reference:</strong> ${safe(order.booking_reference)}</p>
      <p><strong>Pickup:</strong> ${safe(order.pickup_address)}</p>
      <p><strong>Destination:</strong> ${safe(order.destination_address)}</p>
      <p><strong>Package:</strong> ${safe(order.package_type)}</p>
      <p><strong>Estimated price:</strong> ₦${Number(order.estimated_price).toLocaleString()}</p>
      <p><strong>Status:</strong> ${safe(order.delivery_status)}</p>
      <p><strong>Booking date:</strong> ${safe(new Date(order.booking_date).toLocaleString())}</p>
    `;
  });
}

// =====================================
// ADMIN LOGIN
// =====================================

const adminLoginForm = document.getElementById("adminLoginForm");
const adminMessage = document.getElementById("adminMessage");
const adminDashboard = document.getElementById("adminDashboard");
const bookingList = document.getElementById("bookingList");

async function showAdminDashboard() {
  adminDashboard.style.display = "block";
  adminMessage.textContent = "Admin logged in successfully.";
  await loadBookings();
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
      console.error(error);
      adminMessage.textContent = "Login failed: " + error.message;
      return;
    }

    adminLoginForm.reset();
    await showAdminDashboard();
  });
}

// =====================================
// LOAD BOOKINGS FOR ADMIN
// =====================================

async function loadBookings() {
  bookingList.textContent = "Loading bookings...";

  const { data, error } = await db
    .from("delivery_bookings")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    bookingList.textContent = "Could not load bookings: " + error.message;
    return;
  }

  if (!data || data.length === 0) {
    bookingList.textContent = "No bookings yet.";
    return;
  }

  bookingList.innerHTML = data.map(order => `
    <article style="border:1px solid #ddd;padding:15px;margin:12px 0;border-radius:10px">
      <h3>${safe(order.booking_reference || order.id)}</h3>
      <p><strong>Pickup:</strong> ${safe(order.pickup_address)}</p>
      <p><strong>Destination:</strong> ${safe(order.destination_address)}</p>
      <p><strong>Package:</strong> ${safe(order.package_type)}</p>
      <p><strong>Phone:</strong> ${safe(order.customer_phone)}</p>
      <p><strong>Price:</strong> ₦${Number(order.estimated_price).toLocaleString()}</p>
      <label>Delivery status
        <select class="statusSelect" data-id="${safe(order.id)}">
          ${["Pending", "Confirmed", "Picked Up", "In Transit", "Delivered", "Cancelled"].map(status =>
            `<option value="${status}" ${order.status === status ? "selected" : ""}>${status}</option>`
          ).join("")}
        </select>
      </label>
      <button class="button updateStatus" data-id="${safe(order.id)}" type="button">
        Update status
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
        alert("Update failed: " + error.message);
      } else {
        alert("Delivery status updated.");
        await loadBookings();
      }

      button.disabled = false;
      button.textContent = "Update status";
    });
  });
}

// =====================================
// ADMIN LOGOUT AND REFRESH
// =====================================

document.getElementById("adminLogout")?.addEventListener("click", async function() {
  const { error } = await db.auth.signOut();

  if (error) {
    adminMessage.textContent = error.message;
    return;
  }

  adminDashboard.style.display = "none";
  adminMessage.textContent = "You have logged out.";
});

document.getElementById("refreshBookings")?.addEventListener("click", loadBookings);

// Restore an existing admin session
(async function checkAdminSession() {
  const { data } = await db.auth.getSession();

  if (data.session && adminDashboard) {
    await showAdminDashboard();
  }
})();

/* =====================================
   GO DELIVER RIDER MANAGEMENT
===================================== */

async function loadRiders() {
  const riderList = document.getElementById("riderList");
  if (!riderList) return;

  riderList.innerHTML = "Loading riders...";

  const { data, error } = await db
    .from("delivery_riders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    riderList.textContent = "Unable to load riders: " + error.message;
    return;
  }

  if (!data || data.length === 0) {
    riderList.textContent = "No riders registered yet.";
    return;
  }

  riderList.innerHTML = data.map(rider => `
    <div style="border:1px solid #ddd;padding:12px;margin:10px 0;border-radius:8px">
      <h3>${safe(rider.full_name)}</h3>
      <p>Phone: ${safe(rider.phone)}</p>
      <p>Vehicle: ${safe(rider.vehicle_type)}</p>
      <p>Status: ${safe(rider.status)}</p>
      <button class="riderStatusBtn" data-id="${safe(rider.id)}" data-status="${safe(rider.status)}">
        ${rider.status === "Available" ? "Mark Busy" : "Mark Available"}
      </button>
    </div>
  `).join("");

  document.querySelectorAll(".riderStatusBtn").forEach(button => {
    button.addEventListener("click", async function() {
      const newStatus = button.dataset.status === "Available" ? "Busy" : "Available";

      const { error } = await db
        .from("delivery_riders")
        .update({ status: newStatus })
        .eq("id", button.dataset.id);

      if (error) {
        alert("Status update failed: " + error.message);
        return;
      }

      await loadRiders();
    });
  });
}

function setupRiderManagement() {
  const adminDashboard = document.getElementById("adminDashboard");
  if (!adminDashboard || document.getElementById("riderManagement")) return;

  adminDashboard.insertAdjacentHTML("beforeend", `
    <section id="riderManagement" style="margin-top:25px">
      <h2>🚚 Rider Management</h2>

      <form id="riderForm" class="booking-form">
        <label>Rider full name
          <input id="riderName" required placeholder="Full name">
        </label>

        <label>Phone number
          <input id="riderPhone" type="tel" required placeholder="Rider phone">
        </label>

        <label>Vehicle type
          <select id="riderVehicle" required>
            <option value="Motorcycle">Motorcycle</option>
            <option value="Car">Car</option>
            <option value="Van">Van</option>
          </select>
        </label>

        <button class="button" type="submit">Register Rider</button>
      </form>

      <div id="riderMessage"></div>

      <h3>Registered Riders</h3>
      <button id="refreshRiders" type="button" class="button">Refresh Riders</button>
      <div id="riderList"></div>
    </section>
  `);

  document.getElementById("riderForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("riderName").value.trim();
    const phone = document.getElementById("riderPhone").value.trim();
    const vehicle = document.getElementById("riderVehicle").value;
    const message = document.getElementById("riderMessage");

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
    this.reset();
    await loadRiders();
  });

  document.getElementById("refreshRiders").addEventListener("click", loadRiders);
}

const riderObserver = new MutationObserver(() => {
  const dashboard = document.getElementById("adminDashboard");

  if (dashboard && dashboard.style.display !== "none") {
    setupRiderManagement();
  }
});

riderObserver.observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["style"]
});
