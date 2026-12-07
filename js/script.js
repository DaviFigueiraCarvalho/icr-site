const API_URL = "https://api.icravivalista.com.br/api";

const formatAddress = (a) => {
  if (!a) return "";
  const cep = (a.postalCode || "").replace(/^(\d{5})(\d{3})$/, "$1-$2");
  const street = [a.street, a.number].filter(Boolean).join(", ");
  const place = [a.city, a.state].filter(Boolean).join(" - ");
  return [street, a.complement, place, cep].filter(Boolean).join(", ");
};

async function renderUnits() {
  const unitsGrid = document.getElementById("unitsGrid");
  const integratedGrid = document.getElementById("integratedGrid");
  if (!unitsGrid || !integratedGrid) return;

  let federations, churches;
  try {
    [federations, churches] = await Promise.all([
      fetch(`${API_URL}/federations?pageQuantity=500`).then((r) => r.json()),
      fetch(`${API_URL}/churches?pageQuantity=500`).then((r) => r.json()),
    ]);
  } catch {
    unitsGrid.textContent = "Não foi possível carregar as igrejas no momento.";
    return;
  }

  // A API não distingue o tipo da área; estas são as integradas (as demais são federações).
  const INTEGRATED = ["ICA", "ICEE", "SEMEAI"];
  const render = (areas, grid) => {
  const fragment = document.createDocumentFragment();

  areas.forEach((federation) => {
    const areaUnits = churches
      .filter((church) => church.federationId === federation.id)
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    if (!areaUnits.length) return;

    const group = document.createElement("section");
    group.className = "area-group reveal is-visible"; // is-visible: o observer já rodou antes do fetch

    const areaTitle = document.createElement("h3");
    areaTitle.className = "area-title";
    areaTitle.textContent = federation.name;

    const areaGrid = document.createElement("div");
    areaGrid.className = "area-grid";

    areaUnits.forEach((church) => {
      const card = document.createElement("article");
      card.className = "unit-card";

      const title = document.createElement("h3");
      title.textContent = church.name;

      const address = document.createElement("p");
      address.className = "unit-address";
      address.textContent = formatAddress(church.address);

      card.append(title, address);
      areaGrid.appendChild(card);
    });

    group.append(areaTitle, areaGrid);
    fragment.appendChild(group);
  });

  grid.appendChild(fragment);
  };

  render(federations.filter((f) => !INTEGRATED.includes(f.name)), unitsGrid);
  render(federations.filter((f) => INTEGRATED.includes(f.name)), integratedGrid);
}

function setupThemeToggle() {
  const themeToggle = document.getElementById("themeToggle");
  if (!themeToggle) return;

  const STORAGE_KEY = "icr-theme";
  const themes = ["auto", "light", "dark"];

  const savedTheme = localStorage.getItem(STORAGE_KEY);
  const initialTheme = themes.includes(savedTheme) ? savedTheme : "auto";

  applyTheme(initialTheme);

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "auto";
    const currentIndex = themes.indexOf(current);
    const nextTheme = themes[(currentIndex + 1) % themes.length];

    applyTheme(nextTheme);
    localStorage.setItem(STORAGE_KEY, nextTheme);
  });

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);

    if (theme === "light") {
      themeToggle.textContent = "Light";
      return;
    }

    if (theme === "dark") {
      themeToggle.textContent = "Dark";
      return;
    }

    themeToggle.textContent = "Auto";
  }
}

function setupMobileNav() {
  const menuToggle = document.getElementById("menuToggle");
  const nav = document.getElementById("siteNav");

  if (!menuToggle || !nav) return;

  menuToggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

function setupRevealAnimation() {
  const elements = document.querySelectorAll(".reveal");
  if (!elements.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  elements.forEach((element, index) => {
    element.style.transitionDelay = `${Math.min(index * 35, 240)}ms`;
    observer.observe(element);
  });
}

function setupDocumentModal() {
  const triggers = document.querySelectorAll(".doc-trigger");
  const modal = document.getElementById("docModal");
  const modalTitle = document.getElementById("docModalTitle");
  const downloadLink = document.getElementById("docDownload");
  const openTabLink = document.getElementById("docOpenTab");
  const openHereButton = document.getElementById("docOpenHere");
  const preview = document.getElementById("docPreview");
  const previewFrame = document.getElementById("docPreviewFrame");

  if (
    !triggers.length ||
    !modal ||
    !modalTitle ||
    !downloadLink ||
    !openTabLink ||
    !openHereButton ||
    !preview ||
    !previewFrame
  ) {
    return;
  }

  let currentDocFile = "";

  const closeModal = () => {
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    preview.hidden = true;
    previewFrame.src = "";
  };

  const openModalForDoc = (title, file) => {
    currentDocFile = file;
    modalTitle.textContent = title;
    downloadLink.href = file;
    downloadLink.setAttribute("download", "");
    openTabLink.href = file;
    preview.hidden = true;
    previewFrame.src = "";

    modal.hidden = false;
    document.body.classList.add("modal-open");
  };

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const title = trigger.getAttribute("data-doc-title") || "Documento";
      const file = trigger.getAttribute("data-doc-file") || "";

      if (!file) return;
      openModalForDoc(title, file);
    });
  });

  openHereButton.addEventListener("click", () => {
    if (!currentDocFile) return;
    previewFrame.src = currentDocFile;
    preview.hidden = false;
  });

  modal.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.closest("[data-doc-close='true']")) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) {
      closeModal();
    }
  });
}

function setupPixPayment() {
  const pixSection = document.getElementById("pix");
  const copyButtons = document.querySelectorAll(".pix-copy-btn");
  const pixPaymentButton = document.querySelector(".pix-payment-link-btn");
  const feedback = document.getElementById("pixFeedback");
  const qrImage = document.querySelector(".pix-qr");

  if (!pixSection || !feedback) return;

  const pixKey = pixSection.getAttribute("data-pix-key") || "";
  const merchantNameRaw = pixSection.getAttribute("data-pix-merchant") || "FEDERACAO ICR";
  const merchantCityRaw = pixSection.getAttribute("data-pix-city") || "RIO DE JANEIRO";
  const txidRaw = pixSection.getAttribute("data-pix-txid") || "ICRDOACAO";

  if (!pixKey.trim()) return;

  const normalizeAscii = (value) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9 $%*+\-./:]/g, "")
      .toUpperCase();

  const merchantName = normalizeAscii(merchantNameRaw).slice(0, 25) || "FEDERACAO ICR";
  const merchantCity = normalizeAscii(merchantCityRaw).slice(0, 15) || "RIO DE JANEIRO";
  const txid = normalizeAscii(txidRaw).slice(0, 25) || "ICRDOACAO";

  const emv = (id, value) => `${id}${String(value.length).padStart(2, "0")}${value}`;

  const crc16 = (payload) => {
    let crc = 0xffff;
    for (let i = 0; i < payload.length; i += 1) {
      crc ^= payload.charCodeAt(i) << 8;
      for (let bit = 0; bit < 8; bit += 1) {
        if ((crc & 0x8000) !== 0) {
          crc = (crc << 1) ^ 0x1021;
        } else {
          crc <<= 1;
        }
        crc &= 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
  };

  const merchantAccount = emv("00", "BR.GOV.BCB.PIX") + emv("01", pixKey.trim());
  const additionalData = emv("05", txid);

  const payloadWithoutCrc =
    emv("00", "01") +
    emv("26", merchantAccount) +
    emv("52", "0000") +
    emv("53", "986") +
    emv("58", "BR") +
    emv("59", merchantName) +
    emv("60", merchantCity) +
    emv("62", additionalData) +
    "6304";

  const pixPayload = payloadWithoutCrc + crc16(payloadWithoutCrc);
  const generatedPixLink = `pix://pay?payload=${encodeURIComponent(pixPayload)}`;

  if (qrImage) {
    qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=420x420&data=${encodeURIComponent(pixPayload)}`;
  }

  let feedbackTimeout;

  const showFeedback = (message, isError = false) => {
    feedback.textContent = message;
    feedback.classList.toggle("error", isError);

    if (feedbackTimeout) {
      clearTimeout(feedbackTimeout);
    }

    feedbackTimeout = setTimeout(() => {
      feedback.textContent = "";
      feedback.classList.remove("error");
    }, 2800);
  };

  const fallbackCopy = (text) => {
    const input = document.createElement("textarea");
    input.value = text;
    input.setAttribute("readonly", "");
    input.style.position = "absolute";
    input.style.left = "-9999px";
    document.body.appendChild(input);
    input.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(input);
    return copied;
  };

  const copyPayload = async (silent = false) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(pixPayload);
        if (!silent) showFeedback("Codigo PIX copiado.");
        return true;
      }

      const copied = fallbackCopy(pixPayload);
      if (!silent) {
        if (copied) {
          showFeedback("Codigo PIX copiado.");
        } else {
          showFeedback("Nao foi possivel copiar automaticamente.", true);
        }
      }
      return copied;
    } catch (error) {
      if (!silent) showFeedback("Nao foi possivel copiar automaticamente.", true);
      return false;
    }
  };

  copyButtons.forEach((button) => {
    button.addEventListener("click", () => {
      copyPayload(false);
    });
  });

  if (pixPaymentButton) {
    pixPaymentButton.addEventListener("click", async () => {
      const manualLink = pixPaymentButton.getAttribute("data-pix-payment-link") || "";
      const linkToOpen = manualLink.trim() || generatedPixLink;

      await copyPayload(true);
      showFeedback("Tentando abrir o pagamento PIX...");

      window.location.href = linkToOpen;

      setTimeout(() => {
        if (document.visibilityState === "visible") {
          showFeedback("Se nao abriu, o codigo PIX ja foi copiado para colar no app.", true);
        }
      }, 1300);
    });
  }
}

renderUnits();
setupThemeToggle();
setupMobileNav();
setupRevealAnimation();
setupDocumentModal();
setupPixPayment();
