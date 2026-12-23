const categoryNames = ["", "Standard", "Deluxe", "Premium"];
const categoryRates = [0, 1000, 1500, 2000];
const menu = [
  ["Veg Burger", 120, "photo-1568901346375-23c9450c58cd"],
  ["Cheese Pizza", 250, "photo-1513104890138-7c749659a591"],
  ["Pasta", 180, "photo-1473093295043-cdd812d0e601"],
  ["Paneer Tikka", 220, "photo-1567188040759-fb8a883dc6d8"],
  ["Veg Biryani", 200, "photo-1589302168068-964664d93dc0"],
  ["Masala Dosa", 100, "photo-1589301760014-d929f3979dbc"],
  ["French Fries", 90, "photo-1573080496219-bb080dd4f877"],
  ["Veg Sandwich", 110, "photo-1528735602780-2552fd46c7af"],
  ["Coffee", 60, "photo-1509042239860-f550ce710b93"],
  ["Ice Cream", 80, "photo-1560008581-09826d1de69e"]
];
const heroSlides = [
  {
    image: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1400&q=85",
    alt: "A warmly lit, cozy hotel room",
    category: "THE ART OF UNWINDING",
    title: "Your own cozy corner"
  },
  {
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1400&q=85",
    alt: "A colorful, freshly prepared meal",
    category: "FRESH FROM OUR KITCHEN",
    title: "A little something delicious"
  },
  {
    image: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1400&q=85",
    alt: "A calm and inviting hotel bedroom",
    category: "MAKE YOURSELF AT HOME",
    title: "Rest easy, wake happy"
  },
  {
    image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=85",
    alt: "Turquoise ocean waves along a peaceful coastline",
    category: "A MOMENT BY THE WATER",
    title: "Breathe in the sea air"
  },
  {
    image: "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1400&q=85",
    alt: "A freshly prepared meal with colorful ingredients",
    category: "MADE WITH CARE",
    title: "Good food, good company"
  },
  {
    image: "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1400&q=85",
    alt: "A secluded wood cabin surrounded by trees",
    category: "A RETREAT TO REMEMBER",
    title: "Find your quiet place"
  }
];

const saved = JSON.parse(localStorage.getItem("stayoraState") || "null");
let rooms = saved?.rooms || Array.from({ length: 30 }, (_, i) => ({
  roomNumber: 101 + i,
  status: 0,
  category: Math.floor(i / 10) + 1,
  customerID: 0,
  stayDays: 0
}));
let cart = [];
let restaurantOrders = saved?.restaurantOrders || 0;
let revenue = saved?.revenue || 0;
let reservations = saved?.reservations || [];
let restaurantHistory = Array.isArray(saved?.restaurantHistory) ? saved.restaurantHistory : [];
let bookingHistory = Array.isArray(saved?.history)
  ? saved.history
  : rooms.filter(room => room.status === 1 && room.checkInDate && room.checkOutDate).map(room => ({
    id: `existing-stay-${room.roomNumber}-${room.customerID}`,
    eventType: "Checked in",
    eventDate: room.checkInDate,
    customerID: room.customerID,
    roomNumber: room.roomNumber,
    category: room.category,
    checkInDate: room.checkInDate,
    checkOutDate: room.checkOutDate,
    stayDays: room.stayDays,
    cost: calculateRoomBill(room.category, room.stayDays).net
  }));
let currentFilter = "all";
let activeHeroSlide = 0;
let heroTimer;
let heroTransitionTimer;
let slideshowPaused = false;
let calendarMonths = {};

function save() {
  localStorage.setItem("stayoraState", JSON.stringify({ rooms, restaurantOrders, revenue, reservations, restaurantHistory, history: bookingHistory }));
}

function formatRupees(value) {
  return `₹${value.toLocaleString("en-IN")}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function dateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(dateValue, days) {
  const [year, month, day] = dateValue.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function nightsBetween(arrival, departure) {
  const [arrivalYear, arrivalMonth, arrivalDay] = arrival.split("-").map(Number);
  const [departureYear, departureMonth, departureDay] = departure.split("-").map(Number);
  const arrivalTime = Date.UTC(arrivalYear, arrivalMonth - 1, arrivalDay);
  const departureTime = Date.UTC(departureYear, departureMonth - 1, departureDay);
  return (departureTime - arrivalTime) / 86400000;
}

function formatStayDate(dateValue) {
  const [year, month, day] = dateValue.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short"
  });
}

function formatPickerDate(dateValue) {
  const [year, month, day] = dateValue.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function updateDatePickerDisplay(inputId) {
  const input = document.getElementById(inputId);
  document.getElementById(`${inputId}Display`).value = input.value
    ? formatPickerDate(input.value)
    : "";
}

function renderCalendar(inputId) {
  const input = document.getElementById(inputId);
  const picker = input.closest(".date-picker");
  const calendar = picker.querySelector(".calendar-popover");
  const month = calendarMonths[inputId];
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const minimum = input.min;
  const previousMonthLastDate = dateInputValue(new Date(year, monthIndex, 0));
  const blanks = Array.from({ length: firstWeekday }, () => `<span class="calendar-day-spacer" aria-hidden="true"></span>`).join("");
  const days = Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1;
    const value = dateInputValue(new Date(year, monthIndex, day));
    const selected = value === input.value;
    const today = value === dateInputValue();
    const label = new Date(year, monthIndex, day).toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
    const classes = ["calendar-day", selected ? "selected" : "", today ? "today" : ""].filter(Boolean).join(" ");
    return `<button type="button" class="${classes}" data-calendar-date="${value}" aria-label="${label}" ${selected ? 'aria-pressed="true"' : ""} ${value < minimum ? "disabled" : ""}>${day}</button>`;
  }).join("");
  const previousDisabled = previousMonthLastDate < minimum ? "disabled" : "";
  const monthLabel = month.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  calendar.innerHTML = `
    <div class="calendar-heading">
      <button type="button" data-calendar-month="-1" aria-label="Previous month" ${previousDisabled}>‹</button>
      <strong>${monthLabel}</strong>
      <button type="button" data-calendar-month="1" aria-label="Next month">›</button>
    </div>
    <div class="calendar-weekdays" aria-hidden="true">
      <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
    </div>
    <div class="calendar-days">${blanks}${days}</div>`;
}

function closeCalendars() {
  document.querySelectorAll(".calendar-popover").forEach(calendar => {
    calendar.hidden = true;
  });
  document.querySelectorAll(".date-picker-trigger").forEach(button => {
    button.setAttribute("aria-expanded", "false");
  });
}

function openCalendar(inputId) {
  closeCalendars();
  const input = document.getElementById(inputId);
  const dateValue = input.value || input.min || dateInputValue();
  const [year, month] = dateValue.split("-").map(Number);
  calendarMonths[inputId] = new Date(year, month - 1, 1);
  renderCalendar(inputId);
  const picker = input.closest(".date-picker");
  picker.querySelector(".calendar-popover").hidden = false;
  picker.querySelector(".date-picker-trigger").setAttribute("aria-expanded", "true");
}

function resetStayDates() {
  resetDateRange("checkInDate", "checkOutDate", "stayDuration");
}

function resetDateRange(arrivalId, departureId, durationId) {
  const arrival = document.getElementById(arrivalId);
  const departure = document.getElementById(departureId);
  const today = dateInputValue();
  arrival.min = today;
  arrival.value = today;
  departure.min = addDays(today, 1);
  departure.value = departure.min;
  updateDatePickerDisplay(arrivalId);
  updateDatePickerDisplay(departureId);
  document.getElementById(durationId).textContent = "1 night";
}

function updateDateRangeDuration(arrivalId, departureId, durationId) {
  const arrival = document.getElementById(arrivalId);
  const departure = document.getElementById(departureId);
  const nights = nightsBetween(arrival.value, departure.value);
  document.getElementById(durationId).textContent = Number.isInteger(nights) && nights > 0
    ? `${nights} night${nights === 1 ? "" : "s"}`
    : "Choose a departure after arrival.";
}

function calculateRoomBill(category, stayDays) {
  const total = categoryRates[category] * stayDays;
  const discount = stayDays > 5 ? total / 10 : 0;
  return { total, discount, net: total - discount };
}

function dateRangesOverlap(firstArrival, firstDeparture, secondArrival, secondDeparture) {
  return firstArrival < secondDeparture && secondArrival < firstDeparture;
}

function roomAvailableForDates(room, arrival, departure, ignoredReservationId = "") {
  if (room.status === 1) {
    if (!room.checkInDate || !room.checkOutDate) return false;
    if (dateRangesOverlap(room.checkInDate, room.checkOutDate, arrival, departure)) return false;
  }
  return !reservations.some(reservation =>
    reservation.status === "booked" &&
    reservation.roomNumber === room.roomNumber &&
    reservation.id !== ignoredReservationId &&
    dateRangesOverlap(reservation.checkInDate, reservation.checkOutDate, arrival, departure)
  );
}

function findActiveRoomForCustomer(customerID) {
  return rooms.find(room => room.status === 1 && room.customerID === customerID);
}

function findBookedReservationForCustomer(customerID) {
  return reservations.find(reservation =>
    reservation.status === "booked" && reservation.customerID === customerID
  );
}

function findBookedReservationForRoom(roomNumber) {
  return reservations
    .filter(reservation =>
      reservation.status === "booked" && reservation.roomNumber === roomNumber
    )
    .sort((first, second) => first.checkInDate.localeCompare(second.checkInDate))[0] || null;
}

function getRoomInventoryState(room) {
  if (room.status === 1) return "occupied";
  return findBookedReservationForRoom(room.roomNumber) ? "prebooked" : "available";
}

function addHistoryEntry(entry) {
  bookingHistory.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...entry
  });
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function openModal(html) {
  document.getElementById("modalContent").innerHTML = html;
  document.getElementById("modalBackdrop").classList.add("show");
}

function closeModal() {
  document.getElementById("modalBackdrop").classList.remove("show");
}

function switchView(view) {
  document.querySelectorAll(".view").forEach(el => el.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(el => el.classList.remove("active"));
  document.getElementById(`${view}View`).classList.add("active");
  document.querySelector(`.nav-item[data-view="${view}"]`)?.classList.add("active");
  document.getElementById("sidebar")?.classList.remove("open");
  document.querySelector(".sidebar").classList.remove("open");

  const titles = {
    dashboard: "Good morning",
    rooms: "Room inventory",
    prebook: "Pre-book a room",
    checkin: "Check in a guest",
    checkout: "Check out a guest",
    history: "Booking history",
    restaurant: "Restaurant billing"
  };
  document.getElementById("pageTitle").textContent = titles[view];
  if (view === "rooms") renderRooms();
  if (view === "prebook") {
    renderPrebookAvailability();
    renderUpcomingBookings();
  }
  if (view === "checkin") renderAvailability();
  if (view === "checkout") updateCheckoutPreview();
  if (view === "history") renderHistory();
  if (view === "restaurant") renderRestaurantHistory();
}

function renderDashboard() {
  const occupied = rooms.filter(room => room.status === 1).length;
  const expectedStayRevenue = rooms
    .filter(room => room.status === 1)
    .reduce((sum, room) => sum + calculateRoomBill(room.category, room.stayDays).net, 0);
  document.getElementById("totalRooms").textContent = rooms.length;
  document.getElementById("occupiedRooms").textContent = occupied;
  document.getElementById("orderCount").textContent = restaurantOrders;
  document.getElementById("todayRevenue").textContent = formatRupees(revenue + expectedStayRevenue);

  const summary = document.getElementById("categorySummary");
  summary.innerHTML = [1, 2, 3].map(category => {
    const categoryRooms = rooms.filter(room => room.category === category);
    const available = categoryRooms.filter(room => getRoomInventoryState(room) === "available").length;
    const prebookedCount = categoryRooms.filter(room => findBookedReservationForRoom(room.roomNumber)).length;
    const occupiedCount = categoryRooms.filter(room => getRoomInventoryState(room) === "occupied").length;
    const dots = categoryRooms.map(room => {
      const state = getRoomInventoryState(room);
      const hasBooking = Boolean(findBookedReservationForRoom(room.roomNumber));
      const label = hasBooking && state === "occupied" ? "occupied; pre-booked" : state;
      return `<span class="capacity-dot ${state}${hasBooking ? " has-booking" : ""}" title="Room ${room.roomNumber}: ${label}" aria-label="Room ${room.roomNumber}: ${label}"></span>`;
    }).join("");
    return `<article class="category-block">
      <div class="category-head"><strong>${categoryNames[category]}</strong><span>${formatRupees(categoryRates[category])}/night</span></div>
      <div class="capacity"><div class="capacity-row">${dots}</div></div>
      <div class="category-numbers"><span><strong>${available}</strong> available</span><span><strong>${prebookedCount}</strong> pre-booked</span><span><strong>${occupiedCount}</strong> occupied</span></div>
    </article>`;
  }).join("");

  const recent = rooms.filter(room => room.status === 1).slice(-4).reverse();
  document.getElementById("recentStays").innerHTML = recent.length ? recent.map(room => {
    const daysUntilCheckout = room.checkOutDate
      ? nightsBetween(dateInputValue(), room.checkOutDate)
      : null;
    const endingSoon = Number.isInteger(daysUntilCheckout) && daysUntilCheckout <= 1;
    const checkoutInsight = endingSoon
      ? daysUntilCheckout < 0 ? "Past checkout date" : daysUntilCheckout === 0 ? "Ends today" : "Ends tomorrow"
      : "In stay";
    const stayDates = room.checkOutDate
      ? ` · Check-out ${formatStayDate(room.checkOutDate)}`
      : "";
    return `
    <div class="recent-row ${endingSoon ? "ending-soon" : ""}">
      <div class="recent-avatar">${room.customerID}</div>
      <div class="recent-info"><strong>Guest #${room.customerID}</strong><small>Room ${room.roomNumber} · ${room.stayDays} night${room.stayDays === 1 ? "" : "s"}${stayDates}</small></div>
      <span class="status-pill ${endingSoon ? "ending-soon" : "occupied"}">${checkoutInsight}</span>
    </div>`;
  }).join("") : `<div class="preview-empty">No active stays.</div>`;
}

function renderRooms() {
  const grid = document.getElementById("roomGrid");
  const filtered = rooms.filter(room =>
    currentFilter === "all" ||
    (currentFilter === "prebooked"
      ? Boolean(findBookedReservationForRoom(room.roomNumber))
      : getRoomInventoryState(room) === currentFilter)
  );
  grid.innerHTML = filtered.map(room => {
    const state = getRoomInventoryState(room);
    const reservation = findBookedReservationForRoom(room.roomNumber);
    const statusLabel = reservation && state === "occupied"
      ? "Occupied and pre-booked"
      : state === "prebooked" ? "Pre-booked" : state === "occupied" ? "Occupied" : "Available";
    const details = state === "occupied"
      ? `<span>Guest <strong>#${room.customerID}</strong>${reservation ? `<small>Next booking: Customer #${reservation.customerID} · ${formatStayDate(reservation.checkInDate)} – ${formatStayDate(reservation.checkOutDate)}</small>` : ""}</span><b>${room.stayDays} night${room.stayDays === 1 ? "" : "s"}</b>`
      : reservation
        ? `<span>Customer <strong>#${reservation.customerID}</strong><small>${formatStayDate(reservation.checkInDate)} – ${formatStayDate(reservation.checkOutDate)}</small></span><b>Pre-booked</b>`
        : `<span>Ready</span><b>Available</b>`;
    return `
      <article class="room-card ${state}${reservation ? " has-booking" : ""}">
        <div class="room-number"><strong>${room.roomNumber}</strong><span class="room-status" role="img" aria-label="${statusLabel}" title="${statusLabel}"></span></div>
        <div class="room-category">${categoryNames[room.category]}</div>
        <div class="room-detail">${details}</div>
      </article>
    `;
  }).join("");
}

function renderAvailability() {
  const list = document.getElementById("availabilityList");
  const arrival = document.getElementById("checkInDate").value;
  const departure = document.getElementById("checkOutDate").value;
  list.innerHTML = [1, 2, 3].map(category => {
    const count = rooms.filter(room =>
      room.category === category &&
      roomAvailableForDates(room, arrival, departure)
    ).length;
    return `<div class="availability-row"><div><strong>${categoryNames[category]}</strong><span>${formatRupees(categoryRates[category])} / night</span></div><b>${count}</b></div>`;
  }).join("");
}

function renderPrebookAvailability() {
  const list = document.getElementById("prebookRooms");
  const arrival = document.getElementById("prebookCheckIn").value;
  const departure = document.getElementById("prebookCheckOut").value;
  const nights = nightsBetween(arrival, departure);
  if (!arrival || !departure || !Number.isInteger(nights) || nights <= 0) {
    list.innerHTML = `<div class="preview-empty">Choose valid arrival and departure dates.</div>`;
    return;
  }
  const availableRooms = rooms.filter(room =>
    roomAvailableForDates(room, arrival, departure)
  );
  list.innerHTML = availableRooms.length ? availableRooms.map(room => {
    const bill = calculateRoomBill(room.category, nights);
    return `
      <article class="prebook-room-card">
        <div class="prebook-room-heading"><strong>Room ${room.roomNumber}</strong><span>${categoryNames[room.category]}</span></div>
        <p>${formatRupees(categoryRates[room.category])} / night · ${nights} night${nights === 1 ? "" : "s"}</p>
        <div class="prebook-room-total"><span>Stay total</span><strong>${formatRupees(bill.net)}</strong></div>
        ${bill.discount ? `<small>Includes ${formatRupees(bill.discount)} long-stay discount</small>` : ""}
        <button class="primary-button" type="button" data-prebook-room="${room.roomNumber}">Pre-book room</button>
      </article>`;
  }).join("") : `<div class="preview-empty">No rooms are available for these dates.</div>`;
}

function renderUpcomingBookings() {
  const list = document.getElementById("upcomingBookings");
  const upcoming = reservations
    .filter(reservation => reservation.status === "booked")
    .sort((first, second) => first.checkInDate.localeCompare(second.checkInDate));
  list.innerHTML = upcoming.length ? upcoming.map(reservation => `
    <article class="booking-row">
      <div class="booking-main"><strong>Room ${reservation.roomNumber} · ${categoryNames[reservation.category]}</strong><span>Customer #${reservation.customerID}</span></div>
      <div class="booking-dates"><strong>${formatStayDate(reservation.checkInDate)} – ${formatStayDate(reservation.checkOutDate)}</strong><span>${reservation.stayDays} night${reservation.stayDays === 1 ? "" : "s"} · booked ${formatStayDate(reservation.bookedOn)}</span></div>
      <strong class="booking-cost">${formatRupees(reservation.cost)}</strong>
    </article>
  `).join("") : `<div class="preview-empty">No pre-bookings saved yet.</div>`;
}

function renderHistory() {
  const list = document.getElementById("historyList");
  const dateFilter = document.getElementById("historyDate").value;
  const customerFilter = document.getElementById("historyCustomerId").value.trim();
  const records = bookingHistory.filter(record =>
    (!dateFilter || record.eventDate === dateFilter) &&
    (!customerFilter || String(record.customerID) === customerFilter)
  );
  const total = records.reduce((sum, record) => {
    const cost = Number(record.cost);
    return sum + (Number.isFinite(cost) ? cost : 0);
  }, 0);
  document.getElementById("historyTotal").textContent = formatRupees(total);
  document.getElementById("historyTotalLabel").textContent = dateFilter
    ? `Total shown for ${formatPickerDate(dateFilter)}${customerFilter ? ` · Customer #${customerFilter}` : ""}`
    : "Total of shown history entries";
  list.innerHTML = records.length ? records.map(record => `
    <article class="history-row">
      <div class="history-date"><strong>${formatPickerDate(record.eventDate)}</strong><span>${record.eventType}</span></div>
      <div class="history-customer"><strong>Customer #${record.customerID}</strong><span>Room ${record.roomNumber} · ${categoryNames[record.category]}</span></div>
      <div class="history-stay"><strong>${formatStayDate(record.checkInDate)} – ${formatStayDate(record.checkOutDate)}</strong><span>${record.stayDays} night${record.stayDays === 1 ? "" : "s"}</span></div>
      <strong class="history-cost">${formatRupees(record.cost)}</strong>
    </article>
  `).join("") : `<div class="preview-empty">${dateFilter || customerFilter ? "No history matches these filters." : "No booking or stay history has been recorded yet."}</div>`;
}

function renderRestaurantHistory() {
  const list = document.getElementById("restaurantHistoryList");
  const dateFilter = document.getElementById("restaurantHistoryDate").value;
  const orders = restaurantHistory
    .filter(order => !dateFilter || order.eventDate === dateFilter)
    .sort((first, second) =>
      second.eventDate.localeCompare(first.eventDate) ||
      (Date.parse(second.createdAt) || 0) - (Date.parse(first.createdAt) || 0)
    );
  const total = orders.reduce((sum, order) => {
    const amount = Number(order.total);
    return sum + (Number.isFinite(amount) ? amount : 0);
  }, 0);
  document.getElementById("restaurantHistoryTotal").textContent = formatRupees(total);
  document.getElementById("restaurantHistoryTotalLabel").textContent = dateFilter
    ? `Total for ${formatPickerDate(dateFilter)}`
    : "Total across all listed orders";

  const days = [];
  orders.forEach(order => {
    let day = days[days.length - 1];
    if (!day || day.date !== order.eventDate) {
      day = { date: order.eventDate, orders: [] };
      days.push(day);
    }
    day.orders.push(order);
  });

  list.innerHTML = days.length ? days.map(day => {
    const dailyTotal = day.orders.reduce((sum, order) => sum + (Number(order.total) || 0), 0);
    const orderRows = day.orders.map(order => {
      const time = order.createdAt
        ? new Date(order.createdAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
        : "";
      const items = Array.isArray(order.items) ? order.items : [];
      const itemDetails = items.length
        ? items.map(item => `${Number(item.quantity) || 0} × ${escapeHtml(item.name)} · ${formatRupees(Number(item.price) * Number(item.quantity))}`).join("<br>")
        : "Item details unavailable";
      const amount = Number(order.total);
      return `
        <article class="restaurant-order-row">
          <div><strong>${time ? `Order · ${time}` : "Restaurant order"}</strong><span>${itemDetails}</span></div>
          <strong>${formatRupees(Number.isFinite(amount) ? amount : 0)}</strong>
        </article>`;
    }).join("");
    return `
      <section class="restaurant-order-day">
        <header><div><strong>${formatPickerDate(day.date)}</strong><span>${day.orders.length} order${day.orders.length === 1 ? "" : "s"}</span></div><strong>${formatRupees(dailyTotal)}</strong></header>
        ${orderRows}
      </section>`;
  }).join("") : `<div class="preview-empty">${restaurantOrders ? "Earlier orders were saved only as aggregate totals. Orders generated from this update onward will appear here by date." : "No restaurant orders have been recorded yet."}</div>`;
}

function updateCheckinReservationNotice() {
  const notice = document.getElementById("reservationCheckinNotice");
  const customerID = Number(document.getElementById("customerId").value);
  const reservation = Number.isInteger(customerID) && customerID > 0
    ? findBookedReservationForCustomer(customerID)
    : null;

  if (!reservation) {
    notice.hidden = true;
    notice.dataset.reservationId = "";
    return;
  }

  const activeRoom = findActiveRoomForCustomer(customerID);
  const otherBookings = reservations.filter(item =>
    item.status === "booked" &&
    item.customerID === customerID &&
    item.id !== reservation.id
  );
  const reservationMatchesActiveStay = activeRoom &&
    activeRoom.roomNumber === reservation.roomNumber &&
    activeRoom.checkInDate === reservation.checkInDate &&
    activeRoom.checkOutDate === reservation.checkOutDate;
  document.getElementById("reservationCheckinTitle").textContent = activeRoom
    ? reservationMatchesActiveStay
      ? `Customer #${customerID} is already checked into pre-booked Room ${activeRoom.roomNumber}.`
      : `Customer #${customerID} is already checked into Room ${activeRoom.roomNumber}.`
    : `Room ${reservation.roomNumber} is pre-booked for Customer #${customerID}.`;
  document.getElementById("reservationCheckinDetails").textContent = activeRoom
    ? reservationMatchesActiveStay
      ? "Link this booking to the existing stay to remove its duplicate reservation hold."
      : `Room ${reservation.roomNumber} is still pre-booked for ${formatStayDate(reservation.checkInDate)} – ${formatStayDate(reservation.checkOutDate)}. Cancel this duplicate booking to release it.`
    : `${categoryNames[reservation.category]} · ${formatStayDate(reservation.checkInDate)} – ${formatStayDate(reservation.checkOutDate)}.${otherBookings.length ? ` Confirming this will cancel ${otherBookings.length} duplicate pre-booking${otherBookings.length === 1 ? "" : "s"} for this customer.` : ""}`;
  notice.dataset.reservationId = reservation.id;
  notice.hidden = false;
  document.getElementById("confirmReservedCheckIn").hidden = Boolean(activeRoom);
  const resolveButton = document.getElementById("resolveReservationConflict");
  resolveButton.hidden = !activeRoom;
  resolveButton.textContent = reservationMatchesActiveStay
    ? "Link to active stay"
    : "Cancel duplicate pre-booking";

  if (!activeRoom) {
    document.getElementById("checkInDate").value = reservation.checkInDate;
    document.getElementById("checkOutDate").value = reservation.checkOutDate;
    document.querySelector(`input[name="category"][value="${reservation.category}"]`).checked = true;
    updateDatePickerDisplay("checkInDate");
    updateDatePickerDisplay("checkOutDate");
    updateDateRangeDuration("checkInDate", "checkOutDate", "stayDuration");
    renderAvailability();
  }
}

function checkInReservedRoom(reservation) {
  if (reservation.status !== "booked") {
    showToast("This pre-booking is no longer available.");
    return;
  }

  const activeRoom = findActiveRoomForCustomer(reservation.customerID);
  if (activeRoom) {
    showToast(`This customer is already checked into Room ${activeRoom.roomNumber}.`);
    return;
  }

  const stayDays = nightsBetween(reservation.checkInDate, reservation.checkOutDate);
  if (!Number.isInteger(stayDays) || stayDays <= 0 || reservation.checkInDate < dateInputValue()) {
    showToast("This pre-booking has invalid or past stay dates and cannot be checked in.");
    return;
  }

  const room = rooms.find(item => item.roomNumber === reservation.roomNumber);
  if (!room || room.category !== reservation.category || room.status !== 0 ||
      !roomAvailableForDates(room, reservation.checkInDate, reservation.checkOutDate, reservation.id)) {
    showToast(`Room ${reservation.roomNumber} is no longer available for this pre-booking.`);
    return;
  }

  room.status = 1;
  room.customerID = reservation.customerID;
  room.stayDays = stayDays;
  room.checkInDate = reservation.checkInDate;
  room.checkOutDate = reservation.checkOutDate;
  reservation.status = "checked-in";

  cancelOtherCustomerReservations(reservation.customerID, reservation.id);

  addHistoryEntry({
    eventType: "Checked in",
    eventDate: dateInputValue(),
    customerID: reservation.customerID,
    roomNumber: room.roomNumber,
    category: room.category,
    checkInDate: reservation.checkInDate,
    checkOutDate: reservation.checkOutDate,
    stayDays,
    cost: calculateRoomBill(room.category, stayDays).net
  });
  save();
  document.getElementById("checkInForm").reset();
  document.getElementById("reservationCheckinNotice").hidden = true;
  resetStayDates();
  renderDashboard();
  renderAvailability();
  renderPrebookAvailability();
  renderUpcomingBookings();
  renderHistory();
  showToast(`Check-in successful — Room ${room.roomNumber}`);
}

function cancelReservation(reservation) {
  reservation.status = "cancelled";
  addHistoryEntry({
    eventType: "Cancelled",
    eventDate: dateInputValue(),
    customerID: reservation.customerID,
    roomNumber: reservation.roomNumber,
    category: reservation.category,
    checkInDate: reservation.checkInDate,
    checkOutDate: reservation.checkOutDate,
    stayDays: reservation.stayDays,
    cost: reservation.cost
  });
}

function cancelOtherCustomerReservations(customerID, keepReservationId = "") {
  reservations.filter(item =>
    item.status === "booked" &&
    item.customerID === customerID &&
    item.id !== keepReservationId
  ).forEach(cancelReservation);
}

function updateCheckoutPreview() {
  const number = Number(document.getElementById("checkoutRoom").value);
  const room = rooms.find(item => item.roomNumber === number);
  const preview = document.getElementById("checkoutPreview");
  const guest = document.getElementById("checkoutGuest");
  if (!room) {
    preview.innerHTML = `<div class="preview-empty">Enter an occupied room number to preview the bill.</div>`;
    guest.innerHTML = "";
    return;
  }
  if (room.status === 0) {
    preview.innerHTML = `<div class="preview-empty">Room ${number} is already available.</div>`;
    guest.innerHTML = "";
    return;
  }
  const { total, discount, net } = calculateRoomBill(room.category, room.stayDays);
  preview.innerHTML = `
    <div class="preview-row"><span>Guest</span><strong>#${room.customerID}</strong></div>
    <div class="preview-row"><span>Room</span><strong>${room.roomNumber} · ${categoryNames[room.category]}</strong></div>
    <div class="preview-row"><span>Stay</span><strong>${room.stayDays} nights</strong></div>
    <div class="preview-row"><span>Room bill</span><strong>${formatRupees(total)}</strong></div>
    <div class="preview-row"><span>Discount</span><strong>−${formatRupees(discount)}</strong></div>
    <div class="preview-row preview-total"><span>Net bill</span><strong>${formatRupees(net)}</strong></div>`;
  guest.innerHTML = `<div class="availability-row"><div><strong>Customer #${room.customerID}</strong><span>${room.stayDays} nights in room ${room.roomNumber}</span></div><b>₹</b></div>`;
}

function renderMenu() {
  const menuCards = menu.map(([name, price, image]) => `
    <article class="menu-card">
      <div class="menu-item-heading">
        <img src="https://images.unsplash.com/${image}?auto=format&fit=crop&w=240&h=240&q=80" alt="" loading="lazy">
        <strong>${name}</strong>
      </div>
      <small>${formatRupees(price)}</small>
      <button type="button" data-item="${name}" data-price="${price}">+ Add item</button>
    </article>
  `).join("");
  document.getElementById("menuGrid").innerHTML = menuCards + `
    <article class="menu-card">
      <strong>Custom item</strong><small>Set your own name and price</small>
      <button type="button" id="addCustomItem">+ Add custom</button>
    </article>
  `;
  renderCart();
}

function renderCart() {
  const container = document.getElementById("cartItems");
  if (!cart.length) {
    container.innerHTML = `<p class="cart-empty">No items added yet.</p>`;
  } else {
    container.innerHTML = cart.map((item, index) => `
      <div class="cart-row">
        <strong>${item.name}</strong>
        <span>${formatRupees(item.price * item.quantity)}</span>
        <div class="quantity-control">
          <button type="button" data-cart-minus="${index}" aria-label="Decrease quantity">−</button>
          <b>${item.quantity}</b>
          <button type="button" data-cart-plus="${index}" aria-label="Increase quantity">+</button>
        </div>
      </div>
    `).join("");
  }
  document.getElementById("cartTotal").textContent = formatRupees(cart.reduce((sum, item) => sum + item.price * item.quantity, 0));
}

function startHeroAutoplay() {
  clearInterval(heroTimer);
  if (slideshowPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  heroTimer = window.setInterval(() => setHeroSlide(activeHeroSlide + 1), 6000);
}

function setHeroSlide(index) {
  activeHeroSlide = (index + heroSlides.length) % heroSlides.length;
  const slide = heroSlides[activeHeroSlide];
  const image = document.getElementById("heroImage");
  image.classList.add("is-changing");
  clearTimeout(heroTransitionTimer);
  heroTransitionTimer = window.setTimeout(() => {
    image.src = slide.image;
    image.alt = slide.alt;
    document.getElementById("heroCategory").textContent = slide.category;
    document.getElementById("heroTitle").textContent = slide.title;
    image.classList.remove("is-changing");
  }, 180);

  document.querySelectorAll("#heroPagination button").forEach((button, buttonIndex) => {
    const active = buttonIndex === activeHeroSlide;
    button.classList.toggle("active", active);
    button.setAttribute("aria-current", active ? "true" : "false");
  });
}

function setupHeroSlideshow() {
  const pagination = document.getElementById("heroPagination");
  pagination.innerHTML = heroSlides.map((slide, index) => `
    <button type="button" aria-label="Show highlight: ${slide.title}" aria-current="${index === 0 ? "true" : "false"}"
      class="${index === 0 ? "active" : ""}" data-hero-slide="${index}"></button>
  `).join("");
  document.getElementById("heroPrevious").addEventListener("click", () => {
    setHeroSlide(activeHeroSlide - 1);
    startHeroAutoplay();
  });
  document.getElementById("heroNext").addEventListener("click", () => {
    setHeroSlide(activeHeroSlide + 1);
    startHeroAutoplay();
  });
  pagination.addEventListener("click", event => {
    const button = event.target.closest("[data-hero-slide]");
    if (!button) return;
    setHeroSlide(Number(button.dataset.heroSlide));
    startHeroAutoplay();
  });
  document.getElementById("heroToggle").addEventListener("click", event => {
    slideshowPaused = !slideshowPaused;
    const button = event.currentTarget;
    button.textContent = slideshowPaused ? "▶" : "Ⅱ";
    button.setAttribute("aria-label", slideshowPaused ? "Play slideshow" : "Pause slideshow");
    button.title = slideshowPaused ? "Play slideshow" : "Pause slideshow";
    startHeroAutoplay();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearInterval(heroTimer);
    else startHeroAutoplay();
  });
  startHeroAutoplay();
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => switchView(button.dataset.view));
});
document.querySelectorAll("[data-view-target]").forEach(button => {
  button.addEventListener("click", () => switchView(button.dataset.viewTarget));
});
document.getElementById("quickCheckIn").addEventListener("click", () => switchView("checkin"));
document.getElementById("menuButton").addEventListener("click", () => document.querySelector(".sidebar").classList.toggle("open"));
document.getElementById("modalClose").addEventListener("click", closeModal);
document.getElementById("modalBackdrop").addEventListener("click", event => {
  if (event.target === event.currentTarget) closeModal();
});

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    currentFilter = button.dataset.filter;
    renderRooms();
  });
});

document.getElementById("checkInForm").addEventListener("submit", event => {
  event.preventDefault();
  const customerID = Number(document.getElementById("customerId").value);
  const category = Number(document.querySelector('input[name="category"]:checked').value);
  const arrival = document.getElementById("checkInDate").value;
  const departure = document.getElementById("checkOutDate").value;
  const stayDays = nightsBetween(arrival, departure);

  if (!Number.isInteger(customerID) || customerID <= 0) {
    showToast("Enter a valid customer ID.");
    return;
  }
  if (findActiveRoomForCustomer(customerID)) {
    showToast("This customer already has an active room.");
    return;
  }
  const bookedReservation = findBookedReservationForCustomer(customerID);
  if (bookedReservation) {
    updateCheckinReservationNotice();
    return;
  }
  if (!arrival || !departure || arrival < dateInputValue() || !Number.isInteger(stayDays) || stayDays <= 0) {
    showToast("Choose valid arrival and departure dates.");
    return;
  }
  const room = rooms.find(item =>
    item.category === category &&
    item.status === 0 &&
    roomAvailableForDates(item, arrival, departure)
  );
  if (!room) {
    showToast(`No ${categoryNames[category].toLowerCase()} rooms available.`);
    return;
  }
  room.status = 1;
  room.customerID = customerID;
  room.stayDays = stayDays;
  room.checkInDate = arrival;
  room.checkOutDate = departure;
  addHistoryEntry({
    eventType: "Checked in",
    eventDate: dateInputValue(),
    customerID,
    roomNumber: room.roomNumber,
    category,
    checkInDate: arrival,
    checkOutDate: departure,
    stayDays,
    cost: calculateRoomBill(category, stayDays).net
  });
  save();
  event.target.reset();
  resetStayDates();
  renderDashboard();
  renderAvailability();
  renderPrebookAvailability();
  renderUpcomingBookings();
  renderHistory();
  showToast(`Check-in successful — Room ${room.roomNumber}`);
});

document.getElementById("prebookRooms").addEventListener("click", event => {
  const button = event.target.closest("[data-prebook-room]");
  if (!button) return;
  const customerID = Number(document.getElementById("prebookCustomerId").value);
  const arrival = document.getElementById("prebookCheckIn").value;
  const departure = document.getElementById("prebookCheckOut").value;
  const stayDays = nightsBetween(arrival, departure);
  if (!Number.isInteger(customerID) || customerID <= 0) {
    showToast("Enter a valid customer ID before pre-booking.");
    return;
  }
  if (findActiveRoomForCustomer(customerID)) {
    showToast("This customer already has an active room.");
    return;
  }
  const existingReservation = reservations.find(reservation =>
    ["booked", "checked-in"].includes(reservation.status) &&
    reservation.customerID === customerID
  );
  if (existingReservation) {
    showToast(`Customer already has a reservation for Room ${existingReservation.roomNumber}.`);
    return;
  }
  if (!arrival || !departure || arrival < dateInputValue() || !Number.isInteger(stayDays) || stayDays <= 0) {
    showToast("Choose valid arrival and departure dates.");
    return;
  }
  const roomNumber = Number(button.dataset.prebookRoom);
  const room = rooms.find(item => item.roomNumber === roomNumber);
  if (!room || !roomAvailableForDates(room, arrival, departure)) {
    showToast("That room is no longer available for these dates.");
    renderPrebookAvailability();
    return;
  }
  const cost = calculateRoomBill(room.category, stayDays).net;
  const booking = {
    id: `booking-${Date.now()}-${roomNumber}`,
    status: "booked",
    customerID,
    roomNumber,
    category: room.category,
    checkInDate: arrival,
    checkOutDate: departure,
    stayDays,
    bookedOn: dateInputValue(),
    cost
  };
  reservations.push(booking);
  addHistoryEntry({
    eventType: "Pre-booked",
    eventDate: booking.bookedOn,
    customerID,
    roomNumber,
    category: room.category,
    checkInDate: arrival,
    checkOutDate: departure,
    stayDays,
    cost
  });
  save();
  renderPrebookAvailability();
  renderUpcomingBookings();
  renderAvailability();
  renderHistory();
  showToast(`Room ${roomNumber} pre-booked.`);
});

document.getElementById("customerId").addEventListener("input", updateCheckinReservationNotice);
document.getElementById("confirmReservedCheckIn").addEventListener("click", () => {
  const notice = document.getElementById("reservationCheckinNotice");
  const reservation = reservations.find(item =>
    item.id === notice.dataset.reservationId && item.status === "booked"
  );
  if (reservation) checkInReservedRoom(reservation);
});
document.getElementById("dismissReservedCheckIn").addEventListener("click", () => {
  document.getElementById("reservationCheckinNotice").hidden = true;
});
document.getElementById("resolveReservationConflict").addEventListener("click", () => {
  const notice = document.getElementById("reservationCheckinNotice");
  const reservation = reservations.find(item =>
    item.id === notice.dataset.reservationId && item.status === "booked"
  );
  if (!reservation) return;

  const activeRoom = findActiveRoomForCustomer(reservation.customerID);
  if (!activeRoom) {
    updateCheckinReservationNotice();
    return;
  }

  const matchesActiveStay = activeRoom.roomNumber === reservation.roomNumber &&
    activeRoom.checkInDate === reservation.checkInDate &&
    activeRoom.checkOutDate === reservation.checkOutDate;
  if (matchesActiveStay) {
    reservation.status = "checked-in";
    cancelOtherCustomerReservations(reservation.customerID, reservation.id);
  } else {
    cancelReservation(reservation);
    cancelOtherCustomerReservations(reservation.customerID);
  }

  save();
  notice.hidden = true;
  renderDashboard();
  renderAvailability();
  renderPrebookAvailability();
  renderUpcomingBookings();
  renderHistory();
  showToast(matchesActiveStay
    ? `Room ${activeRoom.roomNumber} is linked to the existing pre-booking.`
    : "Duplicate pre-booking cancelled.");
});

document.getElementById("checkoutRoom").addEventListener("input", updateCheckoutPreview);
document.getElementById("checkOutForm").addEventListener("submit", event => {
  event.preventDefault();
  const number = Number(document.getElementById("checkoutRoom").value);
  const room = rooms.find(item => item.roomNumber === number);
  if (!room) {
    showToast("Invalid room number.");
    return;
  }
  if (room.status === 0) {
    showToast("This room is already available.");
    return;
  }
  const { total, discount, net } = calculateRoomBill(room.category, room.stayDays);
  const customerID = room.customerID;
  const checkInDate = room.checkInDate || dateInputValue();
  const checkOutDate = room.checkOutDate || dateInputValue();

  openModal(`
    <div class="bill-modal">
      <p class="panel-kicker">Check-out complete</p>
      <h3 id="modalTitle">Stayora invoice</h3>
      <div class="bill-row"><span>Guest</span><strong>#${customerID}</strong></div>
      <div class="bill-row"><span>Room</span><strong>${room.roomNumber} · ${categoryNames[room.category]}</strong></div>
      <div class="bill-row"><span>Stay</span><strong>${room.stayDays} nights</strong></div>
      <div class="bill-row"><span>Room bill</span><strong>${formatRupees(total)}</strong></div>
      <div class="bill-row"><span>Discount</span><strong>−${formatRupees(discount)}</strong></div>
      <div class="bill-row total"><span>Net bill</span><strong>${formatRupees(net)}</strong></div>
    </div>
  `);

  const reservation = reservations.find(item =>
    item.status === "checked-in" &&
    item.roomNumber === room.roomNumber &&
    item.customerID === customerID
  );
  if (reservation) reservation.status = "completed";
  addHistoryEntry({
    eventType: "Checked out",
    eventDate: dateInputValue(),
    customerID,
    roomNumber: room.roomNumber,
    category: room.category,
    checkInDate,
    checkOutDate,
    stayDays: room.stayDays,
    cost: net
  });
  revenue += net;
  room.status = 0;
  room.customerID = 0;
  room.stayDays = 0;
  room.checkInDate = "";
  room.checkOutDate = "";
  save();
  event.target.reset();
  updateCheckoutPreview();
  renderDashboard();
  renderAvailability();
  renderPrebookAvailability();
  renderUpcomingBookings();
  renderHistory();
});

document.getElementById("menuGrid").addEventListener("click", event => {
  const button = event.target.closest("[data-item]");
  if (button) {
    const name = button.dataset.item;
    const price = Number(button.dataset.price);
    const existing = cart.find(item => item.name === name);
    if (existing) existing.quantity += 1;
    else cart.push({ name, price, quantity: 1 });
    renderCart();
  }
  if (event.target.closest("#addCustomItem")) {
    const name = window.prompt("Custom item name:");
    if (!name?.trim()) return;
    const price = Number(window.prompt("Custom item price:", "100"));
    if (!Number.isFinite(price) || price <= 0) {
      showToast("Enter a valid positive price.");
      return;
    }
    cart.push({ name: name.trim(), price, quantity: 1 });
    renderCart();
  }
});

document.getElementById("cartItems").addEventListener("click", event => {
  const plus = event.target.closest("[data-cart-plus]");
  const minus = event.target.closest("[data-cart-minus]");
  if (plus) cart[Number(plus.dataset.cartPlus)].quantity += 1;
  if (minus) {
    const index = Number(minus.dataset.cartMinus);
    cart[index].quantity -= 1;
    if (cart[index].quantity <= 0) cart.splice(index, 1);
  }
  if (plus || minus) renderCart();
});

document.getElementById("clearCart").addEventListener("click", () => {
  cart = [];
  renderCart();
});

document.getElementById("generateBill").addEventListener("click", () => {
  if (!cart.length) {
    showToast("Add at least one item to generate a bill.");
    return;
  }
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const rows = cart.map(item =>
    `<div class="bill-row"><span>${item.quantity} × ${item.name}</span><strong>${formatRupees(item.price * item.quantity)}</strong></div>`
  ).join("");
  openModal(`
    <div class="bill-modal">
      <p class="panel-kicker">Restaurant</p>
      <h3 id="modalTitle">Itemized bill</h3>
      ${rows}
      <div class="bill-row total"><span>Total</span><strong>${formatRupees(total)}</strong></div>
    </div>
  `);
  const orderDate = dateInputValue();
  restaurantHistory.unshift({
    id: `order-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    eventDate: orderDate,
    createdAt: new Date().toISOString(),
    items: cart.map(item => ({ ...item })),
    total
  });
  restaurantOrders += 1;
  revenue += total;
  cart = [];
  save();
  renderCart();
  renderDashboard();
  showToast("Restaurant bill generated.");
});

const now = new Date();
document.getElementById("today").textContent = now.toLocaleDateString("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long"
});

function setupDateRange(arrivalId, departureId, durationId, onChange) {
  resetDateRange(arrivalId, departureId, durationId);
  const arrival = document.getElementById(arrivalId);
  const departure = document.getElementById(departureId);
  const updateRange = () => {
    if (arrival.value) {
      const earliestDeparture = addDays(arrival.value, 1);
      departure.min = earliestDeparture;
      if (!departure.value || departure.value < earliestDeparture) {
        departure.value = earliestDeparture;
      }
    }
    updateDatePickerDisplay(arrivalId);
    updateDatePickerDisplay(departureId);
    updateDateRangeDuration(arrivalId, departureId, durationId);
    onChange();
  };
  arrival.addEventListener("change", updateRange);
  departure.addEventListener("change", updateRange);
}

document.querySelectorAll("[data-calendar-trigger]").forEach(button => {
  button.addEventListener("click", () => openCalendar(button.dataset.calendarTrigger));
});
document.querySelectorAll(".date-picker-display").forEach(input => {
  input.addEventListener("click", () => openCalendar(input.id.replace("Display", "")));
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openCalendar(input.id.replace("Display", ""));
    }
  });
});
document.querySelectorAll(".calendar-popover").forEach(calendar => {
  calendar.addEventListener("click", event => {
    const picker = calendar.closest(".date-picker");
    const input = picker.querySelector('input[type="hidden"]');
    const monthButton = event.target.closest("[data-calendar-month]");
    if (monthButton) {
      const monthChange = Number(monthButton.dataset.calendarMonth);
      const month = calendarMonths[input.id];
      calendarMonths[input.id] = new Date(month.getFullYear(), month.getMonth() + monthChange, 1);
      renderCalendar(input.id);
      return;
    }
    const dayButton = event.target.closest("[data-calendar-date]");
    if (!dayButton || dayButton.disabled) return;
    input.value = dayButton.dataset.calendarDate;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    closeCalendars();
    picker.querySelector(".date-picker-trigger").focus();
  });
});
document.addEventListener("click", event => {
  if (!event.target.closest(".date-picker")) closeCalendars();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeCalendars();
});
setupDateRange("checkInDate", "checkOutDate", "stayDuration", () => renderAvailability());
setupDateRange("prebookCheckIn", "prebookCheckOut", "prebookStayDuration", () => renderPrebookAvailability());
document.getElementById("historyDate").addEventListener("change", () => {
  updateDatePickerDisplay("historyDate");
  renderHistory();
});
document.getElementById("historyCustomerId").addEventListener("input", renderHistory);
document.getElementById("clearHistoryFilters").addEventListener("click", () => {
  document.getElementById("historyDate").value = "";
  document.getElementById("historyCustomerId").value = "";
  updateDatePickerDisplay("historyDate");
  renderHistory();
});
document.getElementById("restaurantHistoryDate").addEventListener("change", () => {
  updateDatePickerDisplay("restaurantHistoryDate");
  renderRestaurantHistory();
});
document.getElementById("clearRestaurantHistoryFilters").addEventListener("click", () => {
  document.getElementById("restaurantHistoryDate").value = "";
  updateDatePickerDisplay("restaurantHistoryDate");
  renderRestaurantHistory();
});
document.querySelectorAll("[data-restaurant-tab]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-restaurant-tab]").forEach(tab => {
      const active = tab === button;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".restaurant-subview").forEach(subview => subview.classList.remove("active"));
    document.getElementById(`${button.dataset.restaurantTab}RestaurantTab`).classList.add("active");
    if (button.dataset.restaurantTab === "history") renderRestaurantHistory();
  });
});
renderDashboard();
renderRooms();
renderAvailability();
renderPrebookAvailability();
renderUpcomingBookings();
renderHistory();
renderRestaurantHistory();
renderMenu();
setupHeroSlideshow();
