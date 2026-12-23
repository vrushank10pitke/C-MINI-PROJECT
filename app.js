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
let currentFilter = "all";
let activeHeroSlide = 0;
let heroTimer;
let heroTransitionTimer;
let slideshowPaused = false;
let calendarMonths = {};

function save() {
  localStorage.setItem("stayoraState", JSON.stringify({ rooms, restaurantOrders, revenue }));
}

function formatRupees(value) {
  return `₹${value.toLocaleString("en-IN")}`;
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
  const arrival = document.getElementById("checkInDate");
  const departure = document.getElementById("checkOutDate");
  const today = dateInputValue();
  arrival.min = today;
  arrival.value = today;
  departure.min = addDays(today, 1);
  departure.value = departure.min;
  updateDatePickerDisplay("checkInDate");
  updateDatePickerDisplay("checkOutDate");
  document.getElementById("stayDuration").textContent = "1 night";
}

function updateStayDuration() {
  const arrival = document.getElementById("checkInDate");
  const departure = document.getElementById("checkOutDate");
  const nights = nightsBetween(arrival.value, departure.value);
  document.getElementById("stayDuration").textContent = Number.isInteger(nights) && nights > 0
    ? `${nights} night${nights === 1 ? "" : "s"}`
    : "Choose a departure after arrival.";
}

function calculateRoomBill(category, stayDays) {
  const total = categoryRates[category] * stayDays;
  const discount = stayDays > 5 ? total / 10 : 0;
  return { total, discount, net: total - discount };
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
    checkin: "Check in a guest",
    checkout: "Check out a guest",
    restaurant: "Restaurant billing"
  };
  document.getElementById("pageTitle").textContent = titles[view];
  if (view === "rooms") renderRooms();
  if (view === "checkin") renderAvailability();
  if (view === "checkout") updateCheckoutPreview();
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
    const available = categoryRooms.filter(room => room.status === 0).length;
    const occupiedCount = categoryRooms.length - available;
    const dots = categoryRooms.map(room => {
      const state = room.status ? "occupied" : "available";
      return `<span class="capacity-dot ${state}" title="Room ${room.roomNumber}: ${state}" aria-label="Room ${room.roomNumber}: ${state}"></span>`;
    }).join("");
    return `<article class="category-block">
      <div class="category-head"><strong>${categoryNames[category]}</strong><span>${formatRupees(categoryRates[category])}/night</span></div>
      <div class="capacity"><div class="capacity-row">${dots}</div></div>
      <div class="category-numbers"><span><strong>${available}</strong> available</span><span><strong>${occupiedCount}</strong> occupied</span></div>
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
    (currentFilter === "available" && room.status === 0) ||
    (currentFilter === "occupied" && room.status === 1)
  );
  grid.innerHTML = filtered.map(room => `
    <article class="room-card ${room.status ? "occupied" : "available"}">
      <div class="room-number"><strong>${room.roomNumber}</strong><span class="room-status"></span></div>
      <div class="room-category">${categoryNames[room.category]}</div>
      <div class="room-detail">
        ${room.status ? `<span>Guest <strong>#${room.customerID}</strong></span><b>${room.stayDays}d</b>` : `<span>Ready</span><b>Available</b>`}
      </div>
    </article>
  `).join("");
}

function renderAvailability() {
  const list = document.getElementById("availabilityList");
  list.innerHTML = [1, 2, 3].map(category => {
    const count = rooms.filter(room => room.category === category && room.status === 0).length;
    return `<div class="availability-row"><div><strong>${categoryNames[category]}</strong><span>${formatRupees(categoryRates[category])} / night</span></div><b>${count}</b></div>`;
  }).join("");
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
  if (!arrival || !departure || arrival < dateInputValue() || !Number.isInteger(stayDays) || stayDays <= 0) {
    showToast("Choose valid arrival and departure dates.");
    return;
  }
  if (rooms.some(room => room.status === 1 && room.customerID === customerID)) {
    showToast("This customer already has an active room.");
    return;
  }
  const room = rooms.find(item => item.category === category && item.status === 0);
  if (!room) {
    showToast(`No ${categoryNames[category].toLowerCase()} rooms available.`);
    return;
  }
  room.status = 1;
  room.customerID = customerID;
  room.stayDays = stayDays;
  room.checkInDate = arrival;
  room.checkOutDate = departure;
  save();
  event.target.reset();
  resetStayDates();
  renderDashboard();
  renderAvailability();
  showToast(`Check-in successful — Room ${room.roomNumber}`);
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

const arrivalDateInput = document.getElementById("checkInDate");
const departureDateInput = document.getElementById("checkOutDate");
arrivalDateInput.addEventListener("change", () => {
  if (arrivalDateInput.value) {
    const earliestDeparture = addDays(arrivalDateInput.value, 1);
    departureDateInput.min = earliestDeparture;
    if (!departureDateInput.value || departureDateInput.value < earliestDeparture) {
      departureDateInput.value = earliestDeparture;
    }
  }
  updateDatePickerDisplay("checkInDate");
  updateDatePickerDisplay("checkOutDate");
  updateStayDuration();
});
departureDateInput.addEventListener("change", () => {
  updateDatePickerDisplay("checkOutDate");
  updateStayDuration();
});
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
resetStayDates();
renderDashboard();
renderRooms();
renderAvailability();
renderMenu();
setupHeroSlideshow();
