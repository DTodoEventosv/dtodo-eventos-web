/* Dibuja la misma hoja que el PDF (mismas órdenes de jsPDF, en milímetros) pero en una imagen JPG,
   para que la lista con fotos se vea directo en el chat de WhatsApp. Sale una imagen por página. */
function LienzoPDF() {
  this.W = 215.9; this.H = 279.4; this.S = 6; // 6 px por mm → imagen de ~1300 px de ancho
  this.pags = [[]]; this.p = 0;
  this.c = document.createElement("canvas").getContext("2d");
  this.est = { font: "normal", size: 16, text: "rgb(0,0,0)", fill: "rgb(0,0,0)", draw: "rgb(0,0,0)", lw: 0.2 };
}
LienzoPDF.prototype = {
  _rgb: function (a) { return "rgb(" + [].slice.call(a, 0, 3).join(",") + ")"; },
  _fuente: function (e) { return (e.font === "bold" ? "bold " : "") + e.size * 0.3528 + "px Helvetica, Arial, sans-serif"; },
  _op: function (f) { var e = Object.assign({}, this.est); this.pags[this.p].push(function (x) { f(x, e); }); },
  setFont: function (_, estilo) { this.est.font = estilo || "normal"; },
  setFontSize: function (n) { this.est.size = n; },
  setTextColor: function () { this.est.text = this._rgb(arguments); },
  setFillColor: function () { this.est.fill = this._rgb(arguments); },
  setDrawColor: function () { this.est.draw = this._rgb(arguments); },
  setLineWidth: function (n) { this.est.lw = n; },
  addPage: function () { this.pags.push([]); this.p = this.pags.length - 1; },
  setPage: function (n) { this.p = n - 1; },
  getNumberOfPages: function () { return this.pags.length; },
  splitTextToSize: function (t, ancho) {
    this.c.font = this._fuente(this.est);
    var c = this.c, out = [];
    String(t).split("\n").forEach(function (par) {
      var linea = "";
      par.split(" ").forEach(function (pal) {
        var prueba = linea ? linea + " " + pal : pal;
        if (linea && c.measureText(prueba).width > ancho) { out.push(linea); linea = pal; } else linea = prueba;
      });
      out.push(linea);
    });
    return out;
  },
  text: function (t, x, y, o) {
    var lineas = [].concat(t);
    this._op(function (c, e) {
      c.font = this._fuente(e); c.fillStyle = e.text; c.textAlign = (o && o.align) || "left"; c.textBaseline = "alphabetic";
      lineas.forEach(function (l, i) { c.fillText(l, x, y + i * e.size * 0.3528 * 1.15); });
    }.bind(this));
  },
  line: function (x1, y1, x2, y2) {
    this._op(function (c, e) { c.strokeStyle = e.draw; c.lineWidth = e.lw; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); });
  },
  roundedRect: function (x, y, w, h, r, _, modo) {
    this._op(function (c, e) {
      c.beginPath(); c.roundRect(x, y, w, h, r);
      if (modo === "F") { c.fillStyle = e.fill; c.fill(); } else { c.strokeStyle = e.draw; c.lineWidth = e.lw; c.stroke(); }
    });
  },
  addImage: function (src, _, x, y, w, h) {
    var im = new Image(); im.src = src;
    this._op(function (c) { c.drawImage(im, x, y, w, h); });
    (this.cargas = this.cargas || []).push(im.decode().catch(function () {}));
  },
  /** Una imagen JPG por página (una sola imagen muy alta, WhatsApp la achica hasta que no se lee). */
  imagenes: async function () {
    await Promise.all(this.cargas || []);
    var S = this.S, W = this.W, H = this.H;
    return Promise.all(this.pags.map(function (ops) {
      var cv = document.createElement("canvas"); cv.width = Math.round(W * S); cv.height = Math.round(H * S);
      var c = cv.getContext("2d");
      c.fillStyle = "#fff"; c.fillRect(0, 0, cv.width, cv.height); c.scale(S, S);
      ops.forEach(function (f) { f(c); });
      return new Promise(function (ok, mal) { cv.toBlob(function (b) { b ? ok(b) : mal(new Error("sin imagen")); }, "image/jpeg", 0.88); });
    }));
  }
};
