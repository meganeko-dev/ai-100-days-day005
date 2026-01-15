MiniApp.mount(
  {
    id: "day05-number-order",
    title: "数字順クリックゲーム",
    description: "1〜25を順番にクリックして最速を目指そう",
    durationSec: 86400, // 制限なし相当
    meta: "Day5"
  },
  {
    onReset({ el, setMessage, setTime, setScore, state }) {
      state.bag = {
        expected: 1,
        startedAt: null,
        finished: false,
        miss: 0,
      };

      // 25マスを「枠だけ」で最初から表示
      el.area.innerHTML = `<div class="board" id="board"></div>`;
      const board = el.area.querySelector("#board");
      for (let i = 0; i < 25; i++) {
        const btn = document.createElement("button");
        btn.className = "num blank";
        btn.type = "button";
        btn.textContent = "0"; // transparentで見えない
        btn.dataset.n = "";    // startでセット
        btn.disabled = true;   // startで有効化
        board.appendChild(btn);
      }

      // 右パネル内訳初期化
      const breakdown = document.getElementById("breakdown");
      if (breakdown) breakdown.textContent = "（クリアすると表示）";

      setMessage("");
      setTime("--");
      setScore(0);
    },

    onStart({ el, setMessage, setTime, setScore, state }) {
      const nums = Array.from({ length: 25 }, (_, i) => i + 1);
      shuffleInPlace(nums);

      state.bag.expected = 1;
      state.bag.startedAt = performance.now();
      state.bag.finished = false;
      state.bag.miss = 0;

      // 盤面の25ボタンに数字を割り当て
      const board = el.area.querySelector("#board");
      const btns = Array.from(board.querySelectorAll(".num"));

      btns.forEach((btn, i) => {
        btn.textContent = String(nums[i]);
        btn.dataset.n = String(nums[i]);
        btn.classList.remove("blank", "done", "next");
        btn.disabled = false;
      });

      // ハイライト初期化
      highlightNext(board, state.bag.expected);

      // 内訳初期化
      const breakdown = document.getElementById("breakdown");
      if (breakdown) breakdown.textContent = "（クリアすると表示）";

      setMessage("START!");
      setTime("0.0");
      setScore(0);
    },

    onTick({ setTime, state }) {
      if (!state.bag.startedAt || state.bag.finished) return;
      const elapsedSec = (performance.now() - state.bag.startedAt) / 1000;
      setTime(elapsedSec.toFixed(1));
    },

    onClick(e, { el, setMessage, setScore, state, endGame }) {
      if (state.bag.finished) return;

      const t = e.target;
      if (!(t instanceof HTMLElement)) return;
      if (!t.classList.contains("num")) return;

      const n = Number(t.dataset.n);
      const expected = state.bag.expected;

      // ミス → 減点（ゲームオーバーなし）
      if (n !== expected) {
        state.bag.miss += 1;

        const nowMs = performance.now() - state.bag.startedAt;
        const bd = calcScoreBreakdown(nowMs, state.bag.miss);
        setScore(bd.total);

        setMessage(`ミス！ -${bd.missPer}pt（累計${state.bag.miss}回）`);
        flash(t);
        return;
      }

      // 正解
      t.classList.add("done");
      t.disabled = true;
      state.bag.expected += 1;
      setMessage("");

      const board = el.area.querySelector("#board");

      // 25まで押し切りで終了
      if (expected === 25) {
        state.bag.finished = true;

        const elapsedMs = performance.now() - state.bag.startedAt;
        const elapsedSec = elapsedMs / 1000;

        const bd = calcScoreBreakdown(elapsedMs, state.bag.miss);
        setScore(bd.total);

        // 右パネルに内訳（左揃え）
        const breakdown = document.getElementById("breakdown");
        if (breakdown) {
          breakdown.textContent = [
            `クリア記録: ${elapsedSec.toFixed(2)} sec`,
            ``,
            `タイムスコア: ${elapsedSec.toFixed(2)}sec → ${bd.timePenalty}pt 減点`,
            `base ${bd.base}pt - ${bd.timePenalty}pt = ${bd.timeScore}pt`,
            `ミス: ${state.bag.miss}回 × -${bd.missPer}pt = -${bd.missPenalty}pt`,
            ``,
            `total: ${bd.total}pt`
          ].join("\n");
        }

        setMessage("CLEAR!");
        endGame();
        return;
      }

      // 次に押す数字をハイライト（太枠）
      highlightNext(board, state.bag.expected);
    }
  }
);

// ---- scoring ----
function calcScoreBreakdown(elapsedMs, missCount) {
  const base = 100000;
  const timePenalty = Math.floor(elapsedMs / 10); // 0.01秒 = 1pt 減点
  const missPer = 500;
  const missPenalty = missCount * missPer;

  const timeScore = Math.max(0, base - timePenalty);
  const total = Math.max(0, base - timePenalty - missPenalty);

  return { base, timePenalty, timeScore, missPer, missPenalty, total };
}

// ---- helpers ----
function highlightNext(boardEl, expected) {
  const buttons = boardEl.querySelectorAll(".num");
  buttons.forEach((b) => b.classList.remove("next"));
  const next = boardEl.querySelector(`.num[data-n="${expected}"]`);
  if (next && !next.classList.contains("done")) next.classList.add("next");
}

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// function flash(btn) {
//   btn.style.transform = "scale(0.98)";
//   btn.style.opacity = "0.6";
//   setTimeout(() => {
//     btn.style.transform = "";
//     btn.style.opacity = "";
//   }, 120);
// }

function flash(btn) {
  btn.classList.add("miss");
  btn.style.transform = "scale(0.98)";

  setTimeout(() => {
    btn.classList.remove("miss");
    btn.style.transform = "";
  }, 180);
}

// Mobile buttons -> trigger existing buttons
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;

  const action = btn.dataset.action;
  if (action === "start") {
    document.getElementById("startBtn")?.click();
  }
  if (action === "reset") {
    document.getElementById("resetBtn")?.click();
  }
});

