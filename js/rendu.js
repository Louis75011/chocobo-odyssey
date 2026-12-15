"use strict";

/**
 * ============================================================================
 * 4. RENDU PIXEL-ART PROCÉDURAL (CHOCOBO + CHARIOTS)
 * ============================================================================
 */
function drawChocobo(ctx, x, y, opts = {}) {
    const {
        plumageId = gameState.plumage,
        cartId = gameState.cart,
        dir = 1,
        frame = 0,
        scale = 1,
        withCart = true,
        boost = false
    } = opts;

    const p = PLUMAGES[plumageId] || PLUMAGES.yellow;
    const c = CARTS[cartId] || CARTS.sulky;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(dir * scale, scale);
    const bob = Math.sin(frame * 0.35) * 2;

    if (withCart) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-16, -2 + bob * 0.5, 16, 3);

        if (cartId === 'sulky') {
            ctx.fillStyle = c.c1;
            ctx.fillRect(-30, -8 + bob * 0.4, 16, 9);
            ctx.fillStyle = c.c2;
            ctx.fillRect(-28, -11 + bob * 0.4, 12, 3);
        } else if (cartId === 'magitek') {
            ctx.fillStyle = c.c1;
            ctx.fillRect(-34, -12 + bob * 0.3, 20, 13);
            ctx.fillStyle = c.c2;
            ctx.fillRect(-32, -9 + bob * 0.3, 16, 4);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(-31, -17 + bob * 0.3, 4, 5);
        } else if (cartId === 'royal') {
            ctx.fillStyle = c.c1;
            ctx.fillRect(-34, -12 + bob * 0.4, 20, 13);
            ctx.fillStyle = c.c2;
            ctx.fillRect(-31, -10 + bob * 0.4, 14, 7);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(-35, -14 + bob * 0.4, 22, 2);
        } else if (cartId === 'aero') {
            ctx.fillStyle = c.c1;
            ctx.beginPath();
            ctx.moveTo(-36, -4 + bob);
            ctx.lineTo(-14, -4 + bob);
            ctx.lineTo(-18, 3 + bob);
            ctx.lineTo(-34, 3 + bob);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = c.c2;
            ctx.fillRect(-30, -9 + bob, 12, 5);
        }

        if (cartId !== 'aero') {
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.arc(-23, 4, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = c.c2;
            ctx.lineWidth = 1.5;
            ctx.stroke();
        } else {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.5)';
            ctx.fillRect(-34, 5 + bob, 20, 3);
        }
    }

    // Pattes
    const leg = Math.sin(frame * 0.45) * 4;
    ctx.fillStyle = p.beak;
    ctx.fillRect(-3 + leg, 4, 3, 8);
    ctx.fillRect(2 - leg, 4, 3, 8);

    // Corps & Queue
    ctx.fillStyle = p.main;
    ctx.fillRect(-13, -6 + bob, 5, 4);
    ctx.fillRect(-15, -3 + bob, 5, 3);
    ctx.beginPath();
    ctx.ellipse(0, -2 + bob, 8, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Aile
    ctx.fillStyle = p.shade;
    ctx.fillRect(-4, -3 + bob, 6, 4);

    // Cou, Tête & Houppe
    ctx.fillStyle = p.main;
    ctx.fillRect(3, -12 + bob, 5, 9);
    ctx.beginPath();
    ctx.arc(6, -13 + bob, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(2, -20 + bob, 3, 4);
    ctx.fillRect(5, -19 + bob, 3, 3);

    // Bec & Œil
    ctx.fillStyle = p.beak;
    ctx.fillRect(10, -14 + bob, 6, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(7, -15 + bob, 2, 2);

    if (boost) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-20 - (frame % 4) * 3, -6, 8, 3);
    }
    ctx.restore();
}

function drawPlayerTag(ctx, label, x, y) {
    ctx.save();
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(label).width + 8;
    ctx.fillStyle = 'rgba(20, 16, 12, 0.85)';
    ctx.fillRect(x - w / 2, y - 10, w, 14);
    ctx.fillStyle = '#fde047';
    ctx.fillText(label, x, y + 1);
    ctx.restore();
}
