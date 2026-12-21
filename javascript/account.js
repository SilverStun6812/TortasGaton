// Perfiles de prueba: uno con beneficios activos y otro sin beneficios

const STORAGE_KEY = "tortasgaton_account_state_v1";

const SAMPLE_FAVORITES = [
  {
    id: "jardin-encantado",
    title: "Jardín Encantado de Rosas y Macarons",
    priceText: "Referencial desde $84.000",
    image: "../src/assets/images/jardin-encantado-rosas.jpg",
    alt: "Torta Jardín Encantado de Rosas y Macarons decorada con flores y macarons",
    customizeUrl: "personaliza.html?modelo=jardin-encantado",
  },
  {
    id: "gatito-royale",
    title: "Gatito Royale Lambeth",
    priceText: "Referencial desde $72.000",
    image: "../src/assets/images/gatito-royale-lambeth.jpg",
    alt: "Torta Gatito Royale Lambeth con piping clásico y silueta de gato",
    customizeUrl: "personaliza.html?modelo=gatito-royale",
  },
];

const SAMPLE_HISTORY = [
  {
    id: "TG-7104",
    title: "Semi-Naked de Avellana & Higos",
    status: "Entregado",
    meta: "Celebración anterior • 20 porciones",
    reorderUrl: "personaliza.html?reorder=TG-7104",
  },
];

const DEFAULT_STATE = {
  activeUserId: "sofia",
  activeSection: "pedidos",
  users: {
    sofia: {
      id: "sofia",
      name: "Sofía Morales",
      tierText: "Cliente Atelier • 3 Celebraciones",
      hasBenefits: true,
      perkText: "Caja de 6 Galletitas de obsequio",
      preference: "Sin frutos secos en relleno • Buttercream suave",
      counts: { citas: 1, favoritos: SAMPLE_FAVORITES.length },
      addresses: [
        { id: "addr_1", label: "Casa", street: "Av. Principal, Res. El Parque", zone: "Caracas", isDefault: true },
      ],
      favorites: structuredClone(SAMPLE_FAVORITES),
      history: structuredClone(SAMPLE_HISTORY),
      lastReorder: null,
    },
    invitado: {
      id: "invitado",
      name: "Invitado",
      tierText: "Cuenta Invitada • 0 Celebraciones",
      hasBenefits: false,
      perkText: "Sin beneficio activo aún",
      preference: "Sin restricciones registradas",
      counts: { citas: 0, favoritos: 0 },
      addresses: [],
      favorites: [],
      history: [],
      lastReorder: null,
    },
  },
};

function normalizeHistory(list, fallback) {
  const source = Array.isArray(list) ? list : fallback;
  const seen = new Set();
  return source.filter((item) => {
    if (!item || !item.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);

    const parsed = JSON.parse(raw);
    const merged = { ...structuredClone(DEFAULT_STATE), ...parsed };

    merged.users = {
      sofia: {
        ...structuredClone(DEFAULT_STATE.users.sofia),
        ...(parsed.users?.sofia || {}),
        counts: {
          ...DEFAULT_STATE.users.sofia.counts,
          ...(parsed.users?.sofia?.counts || {}),
        },
        addresses: Array.isArray(parsed.users?.sofia?.addresses)
          ? parsed.users.sofia.addresses
          : structuredClone(DEFAULT_STATE.users.sofia.addresses),
        favorites: Array.isArray(parsed.users?.sofia?.favorites)
          ? parsed.users.sofia.favorites
          : structuredClone(DEFAULT_STATE.users.sofia.favorites),
        history: normalizeHistory(
          parsed.users?.sofia?.history,
          structuredClone(DEFAULT_STATE.users.sofia.history)
        ),
      },
      invitado: {
        ...structuredClone(DEFAULT_STATE.users.invitado),
        ...(parsed.users?.invitado || {}),
        counts: {
          ...DEFAULT_STATE.users.invitado.counts,
          ...(parsed.users?.invitado?.counts || {}),
        },
        addresses: Array.isArray(parsed.users?.invitado?.addresses)
          ? parsed.users.invitado.addresses
          : [],
        favorites: Array.isArray(parsed.users?.invitado?.favorites)
          ? parsed.users.invitado.favorites
          : [],
        history: normalizeHistory(parsed.users?.invitado?.history, []),
      },
    };

    return merged;
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

document.addEventListener("DOMContentLoaded", () => {
  const state = loadState();

  const titleEl = document.getElementById("account-welcome-title");
  const tierEl = document.getElementById("account-tier-badge");
  const perkEl = document.getElementById("account-perk-value");
  const userSelect = document.getElementById("account-user-select");
  const logoutBtn = document.getElementById("logout-account-btn");
  const navLinks = Array.from(document.querySelectorAll(".account-nav-link[data-section]"));

  const addressList = document.getElementById("address-list");
  const addressForm = document.getElementById("address-form");
  const toggleFormBtn = document.getElementById("toggle-address-form-btn");
  const cancelFormBtn = document.getElementById("cancel-address-form-btn");

  const editPrefsBtn = document.getElementById("edit-delivery-prefs-btn");
  const prefsPill = document.getElementById("allergy-preference-pill");
  const prefsForm = document.getElementById("prefs-form");
  const prefsInput = document.getElementById("prefs-input");
  const cancelPrefsBtn = document.getElementById("cancel-prefs-form-btn");

  const favoritesGrid = document.getElementById("saved-designs-grid");
  const restoreFavoritesBtn = document.getElementById("restore-sample-favorites-btn");

  const historyCodeEl = document.getElementById("history-panel-code");
  const historyListEl = document.getElementById("history-items-list");
  const restoreHistoryBtn = document.getElementById("restore-sample-history-btn");

  function syncFavoritesCount(user) {
    user.counts = user.counts || {};
    user.favorites = Array.isArray(user.favorites) ? user.favorites : [];
    user.counts.favoritos = user.favorites.length;

    const favPill = document.querySelector('.account-nav-link[data-section="favoritos"] .nav-count-pill');
    if (favPill) {
      favPill.textContent = String(user.favorites.length);
    }
  }

  function renderHistory() {
    if (!historyListEl) return;
    const user = state.users[state.activeUserId] || state.users.sofia;
    const history = Array.isArray(user.history) ? user.history : [];

    if (historyCodeEl) {
      historyCodeEl.textContent = history[0] ? `#${history[0].id}` : "Sin registros";
    }

    if (!history.length) {
      historyListEl.innerHTML = `
        <div class="history-item-box is-empty">
          <p class="empty-state">No hay celebraciones anteriores en este perfil.</p>
        </div>
      `;
      return;
    }

    const reorderNotice = user.lastReorder
      ? `<p class="history-reorder-notice">Reorden guardado: <strong>#${user.lastReorder.id}</strong> (${user.lastReorder.at})</p>`
      : "";

    historyListEl.innerHTML =
      history
        .map(
          (item) => `
            <div class="history-item-box" data-order-id="${item.id}">
              <div class="history-item-top">
                <strong>${item.title}</strong>
                <span class="delivered-pill">${item.status}</span>
              </div>
              <span class="history-item-sub">${item.meta}</span>
              <a href="${item.reorderUrl}" class="btn-reorder-cake" data-reorder-id="${item.id}">
                <i class="fa-solid fa-rotate-left" aria-hidden="true"></i>
                <span>Volver a Pedir</span>
              </a>
            </div>
          `
        )
        .join("") + reorderNotice;
  }

  function renderFavorites() {
    if (!favoritesGrid) return;
    const user = state.users[state.activeUserId] || state.users.sofia;
    const favorites = Array.isArray(user.favorites) ? user.favorites : [];

    syncFavoritesCount(user);

    if (!favorites.length) {
      favoritesGrid.innerHTML = `
        <div class="empty-state saved-favorites-empty">
          <p>No tienes diseños guardados en este perfil.</p>
          <a href="catalogo.html" class="account-inline-link">Ver catálogo</a>
        </div>
      `;
      return;
    }

    favoritesGrid.innerHTML = favorites
      .map(
        (item) => `
          <article class="saved-design-card" data-favorite-id="${item.id}">
            <div class="saved-design-media">
              <img src="${item.image}" alt="${item.alt}">
              <span class="saved-favorite-tag">Favorito</span>
            </div>
            <div class="saved-design-body">
              <h3>${item.title}</h3>
              <p class="saved-design-price">${item.priceText}</p>
              <div class="saved-design-actions">
                <a href="${item.customizeUrl}" class="btn-customize-similar">
                  <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>
                  <span>Personalizar Similar</span>
                </a>
                <button type="button" class="btn-remove-favorite" data-remove-favorite="${item.id}">
                  <i class="fa-regular fa-trash-can" aria-hidden="true"></i>
                  <span>Quitar</span>
                </button>
              </div>
            </div>
          </article>
        `
      )
      .join("");
  }

  function renderAddresses() {
    if (!addressList) return;
    const user = state.users[state.activeUserId] || state.users.sofia;

    const habitualDd = document.getElementById("habitual-address-dd");
    if (habitualDd) {
      const defaultAddr = user.addresses.find((a) => a.isDefault) || user.addresses[0];
      habitualDd.textContent = defaultAddr
        ? `${defaultAddr.street} — ${defaultAddr.zone}`
        : "Sin dirección predeterminada";
    }

    if (!user.addresses.length) {
      addressList.innerHTML = `<li class="empty-state">No hay direcciones guardadas para este perfil.</li>`;
      return;
    }

    addressList.innerHTML = user.addresses
      .map(
        (addr) => `
          <li class="address-item ${addr.isDefault ? "is-default" : ""}" data-id="${addr.id}">
            <div>
              <strong>${addr.label}</strong>
              ${addr.isDefault ? `<span class="default-tag">Predeterminada</span>` : ""}
              <p>${addr.street} — ${addr.zone}</p>
            </div>
            <div class="address-actions">
              ${!addr.isDefault ? `<button type="button" data-action="default" data-id="${addr.id}">Predeterminar</button>` : ""}
              <button type="button" data-action="delete" data-id="${addr.id}">Eliminar</button>
            </div>
          </li>
        `
      )
      .join("");
  }

  function renderPreferences() {
    const user = state.users[state.activeUserId] || state.users.sofia;
    const currentPref = user.preference || "Sin restricciones registradas";

    if (prefsPill) prefsPill.textContent = currentPref;
    if (prefsInput) prefsInput.value = currentPref;
  }

  function render() {
    const user = state.users[state.activeUserId] || state.users.sofia;

    if (titleEl) titleEl.textContent = `Hola, ${user.name}`;
    if (tierEl) {
      tierEl.innerHTML = `<i class="fa-solid fa-award" aria-hidden="true"></i><span>${user.tierText}</span>`;
    }
    if (perkEl) perkEl.textContent = user.perkText;

    if (userSelect) {
      userSelect.innerHTML = Object.values(state.users)
        .map((u) => `<option value="${u.id}" ${u.id === state.activeUserId ? "selected" : ""}>${u.name}</option>`)
        .join("");
    }

    navLinks.forEach((link) => {
      const section = link.dataset.section;
      const isCurrent = section === state.activeSection;
      link.classList.toggle("is-active", isCurrent);
      if (isCurrent) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }

      const pill = link.querySelector(".nav-count-pill");
      if (pill && section in user.counts) {
        pill.textContent = String(user.counts[section]);
      }
    });

    renderAddresses();
    renderPreferences();
    renderFavorites();
    renderHistory();
  }

  userSelect?.addEventListener("change", (e) => {
    state.activeUserId = e.target.value;
    saveState(state);
    render();
  });

  logoutBtn?.addEventListener("click", () => {
    state.activeUserId = state.activeUserId === "invitado" ? "sofia" : "invitado";
    saveState(state);
    render();
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      state.activeSection = link.dataset.section;
      saveState(state);
      render();
    });
  });

  toggleFormBtn?.addEventListener("click", () => {
    if (!addressForm) return;
    addressForm.hidden = !addressForm.hidden;
  });

  cancelFormBtn?.addEventListener("click", () => {
    if (!addressForm) return;
    addressForm.reset();
    addressForm.hidden = true;
  });

  addressForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const formData = new FormData(addressForm);
    const label = String(formData.get("label") || "").trim();
    const street = String(formData.get("street") || "").trim();
    const zone = String(formData.get("zone") || "").trim();
    const makeDefault = Boolean(formData.get("isDefault"));

    if (!label || !street || !zone) return;

    const user = state.users[state.activeUserId] || state.users.sofia;
    const shouldBeDefault = makeDefault || user.addresses.length === 0;

    if (shouldBeDefault) {
      user.addresses.forEach((a) => (a.isDefault = false));
    }

    user.addresses.push({
      id: `addr_${Date.now()}`,
      label,
      street,
      zone,
      isDefault: shouldBeDefault,
    });

    saveState(state);
    addressForm.reset();
    addressForm.hidden = true;
    renderAddresses();
  });

  addressList?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const { action, id } = btn.dataset;
    const user = state.users[state.activeUserId] || state.users.sofia;
    const idx = user.addresses.findIndex((a) => a.id === id);
    if (idx === -1) return;

    if (action === "default") {
      user.addresses.forEach((a) => (a.isDefault = a.id === id));
    } else if (action === "delete") {
      const wasDefault = user.addresses[idx].isDefault;
      user.addresses.splice(idx, 1);
      if (wasDefault && user.addresses.length > 0) {
        user.addresses[0].isDefault = true;
      }
    }

    saveState(state);
    renderAddresses();
  });

  editPrefsBtn?.addEventListener("click", () => {
    if (!prefsForm) return;
    renderPreferences();
    prefsForm.hidden = !prefsForm.hidden;
    if (!prefsForm.hidden) prefsInput?.focus();
  });

  cancelPrefsBtn?.addEventListener("click", () => {
    if (!prefsForm) return;
    renderPreferences();
    prefsForm.hidden = true;
  });

  prefsForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const value = String(prefsInput?.value || "").trim();
    if (!value) return;

    const user = state.users[state.activeUserId] || state.users.sofia;
    user.preference = value;

    saveState(state);
    prefsForm.hidden = true;
    renderPreferences();
  });

  favoritesGrid?.addEventListener("click", (e) => {
    const removeBtn = e.target.closest("button[data-remove-favorite]");
    if (!removeBtn) return;

    const id = removeBtn.dataset.removeFavorite;
    const user = state.users[state.activeUserId] || state.users.sofia;
    user.favorites = (user.favorites || []).filter((fav) => fav.id !== id);

    syncFavoritesCount(user);
    saveState(state);
    renderFavorites();
  });

  restoreFavoritesBtn?.addEventListener("click", () => {
    const user = state.users[state.activeUserId] || state.users.sofia;
    user.favorites = structuredClone(SAMPLE_FAVORITES);

    syncFavoritesCount(user);
    saveState(state);
    renderFavorites();
  });

  historyListEl?.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-reorder-id]");
    if (!link) return;

    const orderId = link.dataset.reorderId;
    const user = state.users[state.activeUserId] || state.users.sofia;
    const found = (user.history || []).find((h) => h.id === orderId);

    user.lastReorder = {
      id: orderId,
      title: found?.title || orderId,
      at: new Date().toLocaleDateString("es-VE"),
    };
    saveState(state);
  });

  restoreHistoryBtn?.addEventListener("click", () => {
    const user = state.users[state.activeUserId] || state.users.sofia;
    user.history = structuredClone(SAMPLE_HISTORY);
    user.lastReorder = null;
    saveState(state);
    renderHistory();
  });

  render();
});