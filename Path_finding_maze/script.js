document.addEventListener("DOMContentLoaded", () => {

  /* =========================
     INTRO / SUNRISE LOGIC
     ========================= */

  const startBtn = document.getElementById("startBtn");
  const intro = document.getElementById("intro");
  const app = document.getElementById("app");
  const explanationBox = document.getElementById("explanation");

  startBtn.addEventListener("click", () => {
    document.body.classList.remove("night");
    document.body.classList.add("day");
    intro.classList.add("exit");

    setTimeout(() => {
      intro.style.display = "none";
      app.classList.remove("hidden");

      explanationBox.innerHTML = `
        <h3>How to Interact</h3>
        <p>
          Click & drag → Draw walls<br>
          Press <b>S</b> + click → Set Start (green)<br>
          Press <b>E</b> + click → Set End (red)
        </p>
        <p>
          Then choose BFS, DFS, or A* to run the algorithm.
        </p>
      `;
    }, 1200);
  });

  /* =========================
     CANVAS SETUP
     ========================= */

  const canvas = document.getElementById("grid");
  const ctx = canvas.getContext("2d");

  const ROWS = 20;
  const COLS = 20;
  const SIZE = 20;

  let start = [0, 0];
  let end = [19, 19];

  let grid = [];
  let parents = {};
  let visitedCount = 0;
  let mouseDown = false;

  let interactionMode = "wall"; // wall | start | end

  /* =========================
     GRID FUNCTIONS
     ========================= */

  function initGrid() {
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    parents = {};
    visitedCount = 0;
    updateStats(0, 0);
  }

  function updateStats(visited, path) {
    document.getElementById("visited").innerText = `Visited: ${visited}`;
    document.getElementById("path").innerText = `Path Length: ${path}`;
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        ctx.strokeRect(c * SIZE, r * SIZE, SIZE, SIZE);

        if (r === start[0] && c === start[1]) ctx.fillStyle = "green";
        else if (r === end[0] && c === end[1]) ctx.fillStyle = "red";
        else if (grid[r][c] === 1) ctx.fillStyle = "blue";
        else if (grid[r][c] === 2) ctx.fillStyle = "yellow";
        else if (grid[r][c] === -1) ctx.fillStyle = "black";
        else continue;

        ctx.fillRect(c * SIZE, r * SIZE, SIZE, SIZE);
      }
    }
  }

  function neighbors(r, c) {
    return [[r+1,c],[r-1,c],[r,c+1],[r,c-1]]
      .filter(([x,y]) =>
        x >= 0 && y >= 0 &&
        x < ROWS && y < COLS &&
        grid[x][y] !== -1
      );
  }

  function heuristic(a, b) {
    return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  }

  /* =========================
     BFS
     ========================= */

  async function bfs() {
    initGrid();
    let queue = [start];
    let visited = new Set();

    explanationBox.innerHTML = `
      <h3>Breadth-First Search (BFS)</h3>
      <p>Explores level by level and guarantees the shortest path.</p>
      <p><b>Time:</b> O(V + E)</p>
    `;

    while (queue.length) {
      const [r,c] = queue.shift();
      const key = `${r},${c}`;
      if (visited.has(key)) continue;

      visited.add(key);
      visitedCount++;
      grid[r][c] = 1;
      updateStats(visitedCount, 0);
      draw();

      if (r === end[0] && c === end[1]) break;

      for (let n of neighbors(r,c)) {
        const nk = `${n[0]},${n[1]}`;
        if (!visited.has(nk)) {
          parents[nk] = key;
          queue.push(n);
        }
      }
      await sleep(30);
    }
    drawPath();
  }

  /* =========================
     DFS
     ========================= */

  async function dfs() {
    initGrid();
    let stack = [start];
    let visited = new Set();

    explanationBox.innerHTML = `
      <h3>Depth-First Search (DFS)</h3>
      <p>Explores deeply and does not guarantee the shortest path.</p>
      <p><b>Time:</b> O(V + E)</p>
    `;

    while (stack.length) {
      const [r,c] = stack.pop();
      const key = `${r},${c}`;
      if (visited.has(key)) continue;

      visited.add(key);
      visitedCount++;
      grid[r][c] = 1;
      updateStats(visitedCount, 0);
      draw();

      if (r === end[0] && c === end[1]) break;

      for (let n of neighbors(r,c)) {
        const nk = `${n[0]},${n[1]}`;
        if (!visited.has(nk)) {
          parents[nk] = key;
          stack.push(n);
        }
      }
      await sleep(30);
    }
    drawPath();
  }

  /* =========================
     A*
     ========================= */

  async function astar() {
    initGrid();

    explanationBox.innerHTML = `
      <h3>A* Search Algorithm</h3>
      <p>Uses f(n) = g(n) + h(n) to guide search toward the goal.</p>
      <p>Guarantees shortest path with admissible heuristic.</p>
      <p><b>Time:</b> O(E log V)</p>
    `;

    let openSet = [start];
    let gScore = { [`${start}`]: 0 };
    let fScore = { [`${start}`]: heuristic(start, end) };
    let visited = new Set();

    while (openSet.length) {
      openSet.sort((a,b) =>
        fScore[`${a}`] - fScore[`${b}`]
      );

      const [r,c] = openSet.shift();
      const key = `${r},${c}`;
      if (visited.has(key)) continue;
      visited.add(key);

      visitedCount++;
      grid[r][c] = 1;
      updateStats(visitedCount, 0);
      draw();

      if (r === end[0] && c === end[1]) break;

      for (let [nr,nc] of neighbors(r,c)) {
        const nk = `${nr},${nc}`;
        const tentativeG = gScore[key] + 1;

        if (gScore[nk] === undefined || tentativeG < gScore[nk]) {
          parents[nk] = key;
          gScore[nk] = tentativeG;
          fScore[nk] = tentativeG + heuristic([nr,nc], end);
          openSet.push([nr,nc]);
        }
      }
      await sleep(30);
    }
    drawPath();
  }

  /* =========================
     PATH DRAW
     ========================= */

  function drawPath() {
    let curr = `${end[0]},${end[1]}`;
    let length = 0;

    while (parents[curr]) {
      const [r,c] = curr.split(",").map(Number);
      if (!(r === start[0] && c === start[1])) {
        grid[r][c] = 2;
        length++;
      }
      curr = parents[curr];
    }
    updateStats(visitedCount, length);
    draw();
  }

  function sleep(ms) {
    return new Promise(res => setTimeout(res, ms));
  }

  /* =========================
     START / END + WALL DRAW
     ========================= */

  document.addEventListener("keydown", e => {
    if (e.key.toLowerCase() === "s") {
      interactionMode = "start";
      explanationBox.innerHTML = `<p><b>Start mode:</b> Click a cell to place START.</p>`;
    }
    if (e.key.toLowerCase() === "e") {
      interactionMode = "end";
      explanationBox.innerHTML = `<p><b>End mode:</b> Click a cell to place END.</p>`;
    }
  });

  canvas.addEventListener("mousedown", e => {
    mouseDown = true;

    const rect = canvas.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left) / SIZE);
    const r = Math.floor((e.clientY - rect.top) / SIZE);

    if (interactionMode === "start") {
      start = [r,c];
      interactionMode = "wall";
      explanationBox.innerHTML = `<p>Start set. Draw walls or choose algorithm.</p>`;
      draw();
      return;
    }

    if (interactionMode === "end") {
      end = [r,c];
      interactionMode = "wall";
      explanationBox.innerHTML = `<p>End set. Draw walls or choose algorithm.</p>`;
      draw();
      return;
    }

    if ((r !== start[0] || c !== start[1]) &&
        (r !== end[0] || c !== end[1])) {
      grid[r][c] = -1;
      draw();
    }
  });

  canvas.addEventListener("mouseup", () => mouseDown = false);

  canvas.addEventListener("mousemove", e => {
    if (!mouseDown || interactionMode !== "wall") return;

    const rect = canvas.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left) / SIZE);
    const r = Math.floor((e.clientY - rect.top) / SIZE);

    if ((r !== start[0] || c !== start[1]) &&
        (r !== end[0] || c !== end[1])) {
      grid[r][c] = -1;
      draw();
    }
  });

  /* =========================
     BUTTONS
     ========================= */

  document.getElementById("bfs").onclick = bfs;
  document.getElementById("dfs").onclick = dfs;
  document.getElementById("astar").onclick = astar;
  document.getElementById("reset").onclick = () => {
    initGrid();
    draw();
    explanationBox.innerHTML = `
      <p>
        Click & drag → Draw walls<br>
        Press <b>S</b> + click → Set Start<br>
        Press <b>E</b> + click → Set End
      </p>
    `;
  };

  initGrid();
  draw();
});
