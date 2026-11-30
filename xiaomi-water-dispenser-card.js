/*
 * Xiaomi Water Dispenser Card (Hot & Cold) - bản khớp entity thật
 *
 * YAML:
 *   type: custom:xiaomi-water-dispenser-card
 *   name: Cây nước nóng lạnh        # tùy chọn
 *   prefix: xiaomi_sg_972748285_v2  # tùy chọn (đây là mặc định)
 *
 * Ghi đè entity (tùy chọn): entities: { target: number.xxx, mode: select.xxx, ... }
 */

const DEFAULT_PREFIX = "xiaomi_sg_972748285_v2";

class XiaomiWaterDispenserCard extends HTMLElement {
  setConfig(config) {
    this._config = config || {};
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  getCardSize() {
    return 7;
  }

  static getStubConfig() {
    return { prefix: DEFAULT_PREFIX };
  }

  // ---------- entity ----------
  _ents() {
    const p = this._config.prefix || DEFAULT_PREFIX;
    const o = this._config.entities || {};
    return {
      target: o.target || `number.${p}_target_temperature_p_2_4`,
      mode: o.mode || `select.${p}_mode_p_4_4`,
      status: o.status || `sensor.${p}_status_p_2_2`,
      fault: o.fault || `sensor.${p}_fault_p_2_1`,
      outTemp: o.outTemp || `sensor.${p}_output_water_temp_p_6_3`, // x10
      coolTemp: o.coolTemp || `sensor.${p}_cool_temp_p_6_4`, // x10
      roomTemp: o.roomTemp || `sensor.${p}_temperature_p_2_3`,
      hasWater: o.hasWater || `sensor.${p}_whether_have_water_p_4_11`,
      pure: o.pure || `sensor.${p}_pure_water_output_p_5_2`,
      rinse: o.rinse || `select.${p}_rinse_status_p_4_5`,
      rinseProg: o.rinseProg || `sensor.${p}_rinse_progress_p_4_6`,
      childLock: o.childLock || `switch.${p}_child_lock_p_4_7`,
      icing: o.icing || `switch.${p}_icing_p_4_1`,
      button: o.button || `switch.${p}_switch_button_p_4_9`,
      buzzer: o.buzzer || `switch.${p}_buzzer_enable_p_4_12`,
      remind: o.remind || `switch.${p}_drink_remind_p_4_8`,
    };
  }

  _s(id) {
    return this._hass.states[id] || null;
  }

  _v(id) {
    const s = this._s(id);
    return s ? s.state : null;
  }

  _n(id) {
    const n = parseFloat(this._v(id));
    return isNaN(n) ? null : n;
  }

  // ---------- hành động ----------
  _toggle(id) {
    this._hass.callService("switch", "toggle", { entity_id: id });
  }

  _setMode(id, opt) {
    this._hass.callService("select", "select_option", { entity_id: id, option: opt });
  }

  _step(id, delta) {
    const s = this._s(id);
    if (!s) return;
    const step = parseFloat(s.attributes.step) || 1;
    const min = s.attributes.min !== undefined ? parseFloat(s.attributes.min) : 0;
    const max = s.attributes.max !== undefined ? parseFloat(s.attributes.max) : 100;
    const v = Math.min(max, Math.max(min, parseFloat(s.state) + delta * step));
    this._hass.callService("number", "set_value", { entity_id: id, value: v });
  }

  // ---------- giao diện ----------
  _render() {
    if (!this._hass || !this._config || !this.shadowRoot) return;
    const e = this._ents();
    const cfg = this._config;

    const out = this._n(e.outTemp);
    const cool = this._n(e.coolTemp);
    const outC = out !== null ? out / 10 : null;
    const coolC = cool !== null ? cool / 10 : null;
    const target = this._n(e.target);
    const room = this._n(e.roomTemp);

    const modeState = this._s(e.mode);
    const mode = modeState ? modeState.state : "";
    const modeOpts = modeState ? modeState.attributes.options || [] : [];
    const m = mode.toLowerCase();

    const status = this._v(e.status) || "unknown";
    const unavailable = status === "unavailable";
    const hasWater = (this._v(e.hasWater) || "").toLowerCase();
    const lack = hasWater === "no" || hasWater === "false" || hasWater === "0";
    const fault = this._n(e.fault);

    // màu theo chế độ
    let accent = "#35b6ff";
    if (/hot|boil|nóng/.test(m)) accent = "#ff4d2e";
    else if (/warm|ấm/.test(m)) accent = "#ff9a3d";
    else if (/room|normal|thường/.test(m)) accent = "#2bbf9a";
    else if (/cold|ice|cool|lạnh/.test(m)) accent = "#35b6ff";
    if (unavailable) accent = "#7a7f87";

    // Đang rót nước: mặc định là khi status KHÁC các trạng thái chờ.
    // Có thể chỉ định rõ bằng: dispense_states: ["Water Out", "Outputting"]
    const idleStates = ["standby", "idle", "unavailable", "unknown", "none", ""];
    const dispenseActive = Array.isArray(cfg.dispense_states)
      ? cfg.dispense_states.map((x) => String(x).toLowerCase()).includes(status.toLowerCase())
      : !idleStates.includes(status.toLowerCase());
    const level = lack ? 8 : 75;
    const waterH = (level / 100) * 120;
    const waterY = 78 + (120 - waterH);

    const statusMap = { standby: "Chờ", unavailable: "Không khả dụng" };
    const statusText = statusMap[status.toLowerCase()] || status;

    const toggles = [
      { id: e.childLock, icon: "mdi:lock", label: "Khóa trẻ em" },
      { id: e.icing, icon: "mdi:snowflake", label: "Làm lạnh" },
      { id: e.button, icon: "mdi:gesture-tap-button", label: "Nút bấm" },
      { id: e.remind, icon: "mdi:bell-ring", label: "Nhắc uống" },
      { id: e.buzzer, icon: "mdi:volume-high", label: "Còi" },
    ].filter((t) => this._s(t.id));

    const chips = [];
    if (room !== null) chips.push({ icon: "mdi:water", text: `Nước thường ${room}°C` });
    if (coolC !== null) chips.push({ icon: "mdi:snowflake-thermometer", text: `Ngăn lạnh ${coolC.toFixed(1)}°C` });
    if (this._n(e.pure) !== null) chips.push({ icon: "mdi:water-pump", text: `Đã xuất ${this._v(e.pure)} ml` });
    const rinse = this._v(e.rinse);
    if (rinse && !/idle|unknown|unavailable/i.test(rinse))
      chips.push({ icon: "mdi:shimmer", text: `Súc rửa: ${rinse} ${this._v(e.rinseProg) || 0}%` });
    if (lack) chips.push({ icon: "mdi:water-alert", text: "Thiếu nước", warn: true });
    if (fault) chips.push({ icon: "mdi:alert", text: `Lỗi mã ${fault}`, warn: true });
    (cfg.extra || []).forEach((id) => {
      const s = this._s(id);
      if (s)
        chips.push({
          icon: s.attributes.icon || "mdi:information-outline",
          text: `${s.attributes.friendly_name || id}: ${s.state}${s.attributes.unit_of_measurement || ""}`,
        });
    });

    const dispTemp = outC !== null ? outC.toFixed(1) : "--";

    this.shadowRoot.innerHTML = `
      <style>
        :host { display:block; }
        ha-card { padding:16px; overflow:hidden; }
        .title { font-size:18px; font-weight:500; margin-bottom:4px;
                 display:flex; justify-content:space-between; align-items:center; }
        .status { font-size:12px; padding:3px 10px; border-radius:12px;
                  background:${accent}22; color:${accent}; font-weight:500; }
        svg { width:100%; max-width:320px; display:block; margin:0 auto; }
        .modes { display:flex; gap:6px; justify-content:center; flex-wrap:wrap; margin:4px 0 8px; }
        .modes button { padding:7px 14px; border-radius:16px; border:none; cursor:pointer; font-size:13px;
             background:var(--secondary-background-color); color:var(--primary-text-color); transition:.2s; }
        .modes button.on { background:${accent}; color:#fff; font-weight:600; }
        .ctrl { display:flex; justify-content:center; align-items:center; gap:14px; margin:6px 0 12px; }
        .ctrl button { width:38px; height:38px; border-radius:50%; border:none; cursor:pointer;
             background:var(--secondary-background-color); color:var(--primary-text-color);
             font-size:22px; line-height:1; }
        .ctrl button:active { transform:scale(.92); }
        .setv { text-align:center; min-width:90px; }
        .setv .v { font-size:22px; font-weight:600; color:${accent}; }
        .setv .l { font-size:11px; opacity:.65; }
        .tg { display:flex; gap:8px; justify-content:center; flex-wrap:wrap; }
        .tg button { display:flex; flex-direction:column; align-items:center; gap:4px;
             padding:9px 12px; border-radius:14px; border:none; cursor:pointer; min-width:70px;
             background:var(--secondary-background-color); color:var(--primary-text-color);
             font-size:11px; transition:.2s; }
        .tg button.on { background:${accent}; color:#fff; }
        .tg ha-icon { --mdc-icon-size:20px; }
        .chips { display:flex; gap:6px; flex-wrap:wrap; justify-content:center; margin-top:10px; }
        .chip { display:flex; align-items:center; gap:4px; font-size:12px; padding:4px 10px;
                border-radius:12px; background:var(--secondary-background-color); }
        .chip.warn { background:#e5393522; color:#e53935; }
        .chip ha-icon { --mdc-icon-size:15px; }
        .stream { stroke-dasharray: 7 5; animation: flow .5s linear infinite; }
        .stream-glow { opacity:.25; }
        .cupwater { transform-box: fill-box; transform-origin: bottom; animation: fill 6s ease-out infinite; }
        .splash { animation: splash .6s ease-out infinite; }
        .splash.b { animation-delay:.3s; }
        .pulse { animation: pulse 2s infinite ease-in-out; }
        @keyframes pulse { 0%,100% {opacity:1} 50% {opacity:.55} }
        @keyframes flow { to { stroke-dashoffset: -12; } }
        @keyframes fill { 0% { transform: scaleY(.05); } 100% { transform: scaleY(.85); } }
        @keyframes splash { 0%{transform:translateY(0);opacity:.9} 100%{transform:translateY(-7px);opacity:0} }
      </style>
      <ha-card>
        <div class="title">
          <span>${cfg.name || "Cây nước nóng lạnh"}</span>
          <span class="status">${statusText}${mode ? " · " + mode : ""}</span>
        </div>

        <svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="body" x1="0" x2="1">
              <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eceef1"/>
            </linearGradient>
            <linearGradient id="water" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stop-color="#7cc8ff"/><stop offset="1" stop-color="#2f8fe0"/>
            </linearGradient>
          </defs>

          <ellipse cx="150" cy="288" rx="105" ry="6" fill="#000" opacity=".12"/>

          <!-- thân sau + bình chứa -->
          <rect x="170" y="38" width="90" height="238" rx="8" fill="url(#body)" stroke="#d9dce1"/>
          <rect x="170" y="38" width="90" height="26" rx="8" fill="#f3f4f6" stroke="#d9dce1"/>
          <rect x="226" y="78" width="12" height="120" rx="6" fill="#dfe3e8"/>
          <rect x="226" y="${waterY}" width="12" height="${waterH}" rx="6"
                fill="${lack ? "#e53935" : "url(#water)"}"/>
          <text x="243" y="86" font-size="7" fill="#9aa0a8">MAX</text>
          <text x="243" y="196" font-size="7" fill="#9aa0a8">MIN</text>
          <g stroke="#c9cdd3" stroke-width="2" stroke-linecap="round">
            <line x1="188" y1="82" x2="188" y2="100"/><line x1="194" y1="82" x2="194" y2="100"/>
            <line x1="200" y1="82" x2="200" y2="100"/>
          </g>

          <!-- cột trước -->
          <rect x="82" y="118" width="94" height="152" fill="#fff" stroke="#e1e4e8"/>
          <!-- đầu máy -->
          <rect x="52" y="52" width="138" height="72" rx="9" fill="url(#body)" stroke="#d9dce1"/>
          <rect x="52" y="52" width="138" height="22" rx="9" fill="#e9ebee"/>
          <path d="M112 100 v-8 q0 -5 5 -5 h10 q5 0 5 5 v8 q0 6 -5 6 h-10 q-5 0 -5 -6z"
                fill="none" stroke="#9aa0a8" stroke-width="2"/>
          <!-- màn hình -->
          <rect x="76" y="58" width="90" height="22" rx="11" fill="#14161a"/>
          <text x="121" y="74" text-anchor="middle" font-size="14" font-weight="700"
                font-family="monospace" fill="${accent}" class="${dispenseActive ? "pulse" : ""}">${dispTemp}°C</text>
          <g fill="#c5c9cf">
            <circle cx="64" cy="82" r="2.2"/><circle cx="96" cy="86" r="2.2"/>
            <circle cx="146" cy="86" r="2.2"/><circle cx="178" cy="82" r="2.2"/>
          </g>

          <!-- vòi -->
          <rect x="108" y="124" width="26" height="6" rx="3" fill="#b9bdc4"/>

          <!-- khay hứng -->
          <path d="M68 270 h118 l-8 18 h-102z" fill="#e3e6ea" stroke="#cfd3d9"/>
          <g stroke="#b4b9c1" stroke-width="2" stroke-linecap="round">
            <line x1="92" y1="276" x2="98" y2="284"/><line x1="106" y1="276" x2="112" y2="284"/>
            <line x1="120" y1="276" x2="126" y2="284"/><line x1="134" y1="276" x2="140" y2="284"/>
            <line x1="148" y1="276" x2="154" y2="284"/><line x1="162" y1="276" x2="168" y2="284"/>
          </g>

          <!-- ly đặt dưới vòi (vòi ở x=121) -->
          <g>
            <path d="M136 246 q13 2 0 16" fill="none" stroke="#b9bdc4" stroke-width="3"/>
            <rect x="106" y="238" width="30" height="32" rx="4" fill="#fff" stroke="#b9bdc4" stroke-width="1.5"/>
            ${
              dispenseActive
                ? `<rect class="cupwater" x="108" y="240" width="26" height="28" rx="2" fill="${accent}" opacity=".75"/>`
                : ""
            }
          </g>

          <!-- nước chảy từ vòi xuống ly -->
          ${
            dispenseActive
              ? `<line class="stream-glow" x1="121" y1="130" x2="121" y2="262" stroke="${accent}" stroke-width="7" stroke-linecap="round"/>
                 <line class="stream" x1="121" y1="130" x2="121" y2="262" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
                 <circle class="splash" cx="117" cy="242" r="1.6" fill="${accent}"/>
                 <circle class="splash b" cx="125" cy="242" r="1.6" fill="${accent}"/>`
              : ""
          }
        </svg>

        ${
          modeOpts.length
            ? `<div class="modes">${modeOpts
                .map((o) => `<button data-mode="${o}" class="${o === mode ? "on" : ""}">${o}</button>`)
                .join("")}</div>`
            : ""
        }

        ${
          this._s(e.target)
            ? `<div class="ctrl">
                 <button id="minus">−</button>
                 <div class="setv"><div class="v">${target !== null ? target + "°C" : "--"}</div>
                 <div class="l">Nhiệt độ cài đặt</div></div>
                 <button id="plus">+</button>
               </div>`
            : ""
        }

        ${
          toggles.length
            ? `<div class="tg">${toggles
                .map(
                  (t) => `<button data-id="${t.id}" class="${this._v(t.id) === "on" ? "on" : ""}">
                            <ha-icon icon="${t.icon}"></ha-icon>${t.label}</button>`
                )
                .join("")}</div>`
            : ""
        }

        ${
          chips.length
            ? `<div class="chips">${chips
                .map((c) => `<span class="chip ${c.warn ? "warn" : ""}"><ha-icon icon="${c.icon}"></ha-icon>${c.text}</span>`)
                .join("")}</div>`
            : ""
        }
      </ha-card>
    `;

    const root = this.shadowRoot;
    root.querySelectorAll(".tg button").forEach((b) => b.addEventListener("click", () => this._toggle(b.dataset.id)));
    root.querySelectorAll(".modes button").forEach((b) =>
      b.addEventListener("click", () => this._setMode(e.mode, b.dataset.mode))
    );
    const minus = root.getElementById("minus");
    const plus = root.getElementById("plus");
    if (minus) minus.addEventListener("click", () => this._step(e.target, -1));
    if (plus) plus.addEventListener("click", () => this._step(e.target, +1));
  }
}

customElements.define("xiaomi-water-dispenser-card", XiaomiWaterDispenserCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "xiaomi-water-dispenser-card",
  name: "Xiaomi Water Dispenser Card",
  description: "Card cây nước nóng lạnh Xiaomi/Mijia",
});
