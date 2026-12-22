 
const SUPABASE_URL = "https://rtpdfjtxvhkubnqujtrz.supabase.co";
const SUPABASE_KEY = "sb_publishable_4hrMWJo8wnDVr60Us8xpJQ_ks5HR0tP";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[c]));
}

function generateReference() {
  return "GD-" + Date.now().toString().slice(-8);
}

const bookingForm = document.getElementById("bookingForm");
const estimate = document.getElementById("estimate");

if (bookingForm) {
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

    const reference = generateReference();

    estimate.textContent = "Submitting booking...";

    const { error } = await db.from("delivery_bookings").insert([{
      pickup_address: pickup,
      destination_address: destination,
      package_type: packageType,
      customer_phone: phone,
      estimated_price: price,
      booking_reference: reference,
      status: "Pending"
    }]);

    if (error) {
      estimate.textContent = "Booking failed: " + error.message;
      return;
    }

    estimate.innerHTML = `
      Booking submitted successfully!<br>
      Your reference: <strong>${safe(reference)}</strong><br>
      Estimated price: ₦${price.toLocaleString()}<br>
      Status: Pending
    `;

    bookingForm.reset();
  });
}

/* TRACKING SECTION */

function createTrackingSection() {
  if (document.getElementById("trackingForm")) return;

  const section = document.createElement("section");
  section.innerHTML = `
    <h2>Track Your Delivery</h2>
    <form id="trackingForm">
      <input id="trackReference" placeholder="Booking reference" required>
      <input id="trackPhone" placeholder="Customer phone number" required>
      <button type="submit">Track Delivery</button>
    </form>
    <div id="trackResult"></div>
  `;

  document.body.appendChild(section);

  document.getElementById("trackingForm").addEventListener("submit", async e => {
    e.preventDefault();

    const reference = document.getElementById("trackReference").value.trim();
    const phone = document.getElementById("trackPhone").value.trim();
    const result = document.getElementById("trackResult");

    result.textContent = "Searching delivery...";

    const { data, error } = await db.rpc("track_delivery", {
      p_order_reference: reference,
      p_customer_phone: phone
    });

    if (error || !data || !data.length) {
      result.textContent = "Delivery not found. Check your reference and phone.";
      return;
    }

    const order = data[0];

    result.innerHTML = `
      <h3>Delivery Information</h3>
      <p>Reference: ${safe(order.booking_reference)}</p>
      <p>Pickup: ${safe(order.pickup_address)}</p>
      <p>Destination: ${safe(order.destination_address)}</p>
      <p>Package: ${safe(order.package_type)}</p>
      <p>Price: ₦${safe(order.estimated_price)}</p>
      <p>Status: <strong>${safe(order.status)}</strong></p>
    `;
  });
}

/* ADMIN AND RIDER DASHBOARD */

let currentAdmin = false;

function createAdminSection() {
  if (document.getElementById("adminLoginForm")) return;

  const section = document.createElement("section");

  section.innerHTML = `
    <h2>GO DELIVER Admin Dashboard</h2>

    <form id="adminLoginForm">
      <input id="adminEmail" type="email" placeholder="Admin email" required>
      <input id="adminPassword" type="password" placeholder="Password" required>
      <button type="submit">Admin Login</button>
    </form>

    <p id="adminMessage"></p>

    <div id="adminDashboard" style="display:none">
      <h3>Dashboard Statistics</h3>
      <div id="dashboardStats"></div>

      <h3>Delivery Bookings</h3>
      <div id="bookingList"></div>

      <h3>Register Rider</h3>
      <form id="riderForm">
        <input id="riderName" placeholder="Rider full name" required>
        <input id="riderPhone" placeholder="Rider phone number" required>
        <select id="riderVehicle" required>
          <option value="">Select vehicle</option>
          <option value="Motorcycle">Motorcycle</option>
          <option value="Car">Car</option>
          <option value="Van">Van</option>
        </select>
        <button type="submit">Register Rider</button>
      </form>

      <p id="riderMessage"></p>

      <h3>Registered Riders</h3>
      <div id="riderList"></div>

      <button id="refreshDashboard">Refresh Dashboard</button>
      <button id="adminLogout">Logout</button>
    </div>
  `;

  document.body.appendChild(section);

  document.getElementById("adminLoginForm").addEventListener("submit", async e => {
    e.preventDefault();

    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;
    const message = document.getElementById("adminMessage");

    message.textContent = "Logging in...";

    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      message.textContent = "Login failed: " + error.message;
      return;
    }

    currentAdmin = true;
    message.textContent = "Admin login successful.";

    document.getElementById("adminDashboard").style.display = "block";

    await loadBookings();
    await loadRiders();
  });

  document.getElementById("riderForm").addEventListener("submit", async e => {
    e.preventDefault();

    const message = document.getElementById("riderMessage");

    const rider = {
      full_name: document.getElementById("riderName").value.trim(),
      phone: document.getElementById("riderPhone").value.trim(),
      vehicle_type: document.getElementById("riderVehicle").value,
      status: "Available"
    };

    const { error } = await db.from("delivery_riders").insert([rider]);

    if (error) {
      message.textContent = "Rider registration failed: " + error.message;
      return;
    }

    message.textContent = "Rider registered successfully!";
    e.target.reset();

    await loadRiders();
  });

  document.getElementById("refreshDashboard").addEventListener("click", async () => {
    await loadBookings();
    await loadRiders();
  });

  document.getElementById("adminLogout").addEventListener("click", async () => {
    await db.auth.signOut();
    currentAdmin = false;
    document.getElementById("adminDashboard").style.display = "none";
    document.getElementById("adminMessage").textContent = "Logged out.";
  });
}

/* LOAD BOOKINGS AND SHOW ASSIGNED RIDER */

async function loadBookings() {
  const list = document.getElementById("bookingList");
  const stats = document.getElementById("dashboardStats");

  if (!list || !currentAdmin) return;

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
    <p>Confirmed: <strong>${orders.filter(o => o.status === "Confirmed").length}</strong></p>
    <p>In transit: <strong>${orders.filter(o => o.status === "In Transit").length}</strong></p>
    <p>Delivered: <strong>${orders.filter(o => o.status === "Delivered").length}</strong></p>
  `;

  if (!orders.length) {
    list.textContent = "No bookings found.";
    return;
  }

  const { data: riders } = await db
    .from("delivery_riders")
    .select("id,full_name,phone,status")
    .order("full_name");

  list.innerHTML = orders.map(order => `
    <article style="border:1px solid #ddd;padding:14px;margin:12px 0;border-radius:10px">

      <h3>${safe(order.booking_reference || order.id)}</h3>

      <p>Pickup: ${safe(order.pickup_address)}</p>
      <p>Destination: ${safe(order.destination_address)}</p>
      <p>Package: ${safe(order.package_type)}</p>
      <p>Customer Phone: ${safe(order.customer_phone)}</p>
      <p>Price: ₦${safe(order.estimated_price)}</p>
      <p>Status: <strong>${safe(order.status)}</strong></p>

      <p><strong>Assigned Rider:</strong>
        ${safe(order.assigned_rider_name || "Not assigned")}
      </p>

      <p><strong>Rider Phone:</strong>
        ${safe(order.assigned_rider_phone || "Not assigned")}
      </p>

      <label>Change Status</label>

      <select class="statusSelect" data-id="${safe(order.id)}">
        <option ${order.status === "Pending" ? "selected" : ""}>Pending</option>
        <option ${order.status === "Confirmed" ? "selected" : ""}>Confirmed</option>
        <option ${order.status === "In Transit" ? "selected" : ""}>In Transit</option>
        <option ${order.status === "Delivered" ? "selected" : ""}>Delivered</option>
        <option ${order.status === "Cancelled" ? "selected" : ""}>Cancelled</option>
      </select>

      <button class="updateStatus" data-id="${safe(order.id)}">
        Update Status
      </button>

      <hr>

      <label>Assign Rider</label>

      <select class="assignRiderSelect" data-id="${safe(order.id)}">
        <option value="">Select Rider</option>

        ${(riders || []).map(rider => `
          <option value="${safe(rider.id)}"
            ${order.assigned_rider_id === rider.id ? "selected" : ""}
            ${rider.status === "Busy" && order.assigned_rider_id !== rider.id ? "disabled" : ""}>
            ${safe(rider.full_name)} - ${safe(rider.status)}
          </option>
        `).join("")}
      </select>

      <button class="assignRiderBtn" data-id="${safe(order.id)}">
        Assign Rider
      </button>

      <button class="removeRiderBtn" data-id="${safe(order.id)}">
        Remove Rider
      </button>

      <p class="assignmentMessage"></p>

    </article>
  `).join("");

  document.querySelectorAll(".updateStatus").forEach(button => {
    button.addEventListener("click", async () => {
      const id = button.dataset.id;
      const select = document.querySelector(`.statusSelect[data-id="${id}"]`);

      const { error } = await db.from("delivery_bookings")
        .update({ status: select.value })
        .eq("id", id);

      if (error) {
        alert("Status update failed: " + error.message);
        return;
      }

      await loadBookings();
    });
  });

  document.querySelectorAll(".assignRiderBtn").forEach(button => {
    button.addEventListener("click", async () => {
      const id = button.dataset.id;
      const article = button.closest("article");
      const select = article.querySelector(".assignRiderSelect");
      const message = article.querySelector(".assignmentMessage");
      const riderId = select.value;

      if (!riderId) {
        message.textContent = "Please select a rider.";
        return;
      }

      const rider = (riders || []).find(r => r.id === riderId);

      if (!rider) {
        message.textContent = "Rider not found.";
        return;
      }

      if (rider.status === "Busy" && rider.id !== orders.find(o => o.id === id)?.assigned_rider_id) {
        message.textContent = "This rider is already busy.";
        return;
      }

      message.textContent = "Assigning rider...";

      const oldOrder = orders.find(o => o.id === id);
      const oldRiderId = oldOrder?.assigned_rider_id;

      const { error } = await db.from("delivery_bookings")
        .update({
          assigned_rider_id: rider.id,
          assigned_rider_name: rider.full_name,
          assigned_rider_phone: rider.phone,
          status: "Confirmed"
        })
        .eq("id", id);

      if (error) {
        message.textContent = "Assignment failed: " + error.message;
        return;
      }

      await db.from("delivery_riders")
        .update({ status: "Busy" })
        .eq("id", rider.id);

      if (oldRiderId && oldRiderId !== rider.id) {
        await db.from("delivery_riders")
          .update({ status: "Available" })
          .eq("id", oldRiderId);
      }

      message.textContent = "Rider assigned successfully!";

      await loadBookings();
      await loadRiders();
    });
  });

  document.querySelectorAll(".removeRiderBtn").forEach(button => {
    button.addEventListener("click", async () => {
      const id = button.dataset.id;
      const order = orders.find(o => o.id === id);

      if (!order || !order.assigned_rider_id) {
        alert("No rider assigned to this booking.");
        return;
      }

      const { error } = await db.from("delivery_bookings")
        .update({
          assigned_rider_id: null,
          assigned_rider_name: null,
          assigned_rider_phone: null
        })
        .eq("id", id);

      if (error) {
        alert("Could not remove rider: " + error.message);
        return;
      }

      await db.from("delivery_riders")
        .update({ status: "Available" })
        .eq("id", order.assigned_rider_id);

      await loadBookings();
      await loadRiders();
    });
  });
}

/* LOAD RIDERS */

async function loadRiders() {
  const list = document.getElementById("riderList");

  if (!list || !currentAdmin) return;

  list.textContent = "Loading riders...";

  const { data, error } = await db.from("delivery_riders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Unable to load riders: " + error.message;
    return;
  }

  if (!data || !data.length) {
    list.textContent = "No riders registered.";
    return;
  }

  list.innerHTML = data.map(rider => `
    <article style="border:1px solid #ddd;padding:12px;margin:10px 0;border-radius:10px">
      <h3>${safe(rider.full_name)}</h3>
      <p>Phone: ${safe(rider.phone)}</p>
      <p>Vehicle: ${safe(rider.vehicle_type)}</p>
      <p>Status: <strong>${safe(rider.status)}</strong></p>

      <button class="toggleRider" data-id="${safe(rider.id)}"
        data-status="${safe(rider.status)}">
        Set ${rider.status === "Available" ? "Busy" : "Available"}
      </button>
    </article>
  `).join("");

  document.querySelectorAll(".toggleRider").forEach(button => {
    button.addEventListener("click", async () => {
      const id = button.dataset.id;
      const nextStatus = button.dataset.status === "Available" ? "Busy" : "Available";

      const { error } = await db.from("delivery_riders")
        .update({ status: nextStatus })
        .eq("id", id);

      if (error) {
        alert("Rider status update failed: " + error.message);
        return;
      }

      await loadRiders();
      await loadBookings();
    });
  });
}

/* START PLATFORM */

createTrackingSection();
createAdminSection();
