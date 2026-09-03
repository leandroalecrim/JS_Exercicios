const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");

class Element {
    constructor() {
        this.children = [];
        this.style = {};
        this.attributes = {};
        this.listeners = {};
        this.value = "";
        this.classList = { add() {}, toggle() {} };
    }
    set innerHTML(value) { this.children = []; }
    appendChild(child) { this.children.push(child); }
    setAttribute(key, value) { this.attributes[key] = value; }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    dispatchEvent(event) { this.listeners[event.type]?.(event); }
    focus() {}
    scrollIntoView() {}
    reportValidity() {
        const value = Number(this.value);
        return Number.isInteger(value) && value > 0;
    }
}

function setup(data = [], date = new Date().toLocaleDateString("pt-BR")) {
    const elements = {};
    const storage = new Map([
        ["exercise_control", JSON.stringify(data)],
        ["exercise_control_date", date]
    ]);
    let tick;
    const context = vm.createContext({
        document: {
            getElementById: id => elements[id] ??= new Element(),
            createElement: () => new Element()
        },
        localStorage: {
            getItem: key => storage.get(key) ?? null,
            setItem: (key, value) => storage.set(key, String(value))
        },
        Event: class { constructor(type) { this.type = type; } },
        setInterval: callback => { tick = callback; return 1; },
        clearInterval() {},
        navigator: {}
    });
    const run = code => vm.runInContext(code, context);
    run(fs.readFileSync(require("node:path").join(__dirname, "../script.js"), "utf8"));
    return { run, elements, storage, tick: () => tick() };
}

test("cadastro, conclusão, edição e persistência da meta", () => {
    const { run, storage } = setup();
    run('addExercise("Treino", "Agachamento", "repetitions", 15, 4)');
    run("completeRepetitionExercise(0, 0)");
    assert.equal(run('createGoalProgress(1, 4, "Meta").children[0].textContent'), "1/4 • 25%");
    assert.equal(run('createGoalProgress(1, 4, "Meta").children[1].attributes["aria-valuetext"]'), "1 de 4 séries — 25%");
    run("startEditingExercise(0, 0)");
    assert.equal(run("exerciseDailyGoal.value"), 4);
    run('updateExercise("Novo grupo", "Agachamento", "repetitions", 20, 2)');
    assert.equal(run("groups[0].exercises[0].repeats"), 1);
    assert.equal(run("groups[0].exercises[0].dailyGoal"), 2);
    const reloaded = setup(JSON.parse(storage.get("exercise_control")));
    assert.equal(reloaded.run("groups[0].exercises[0].dailyGoal"), 2);
    run("resetDay()");
    assert.equal(run("groups[0].exercises[0].repeats"), 0);
    assert.equal(run("groups[0].exercises[0].dailyGoal"), 2);
});

test("cronômetro e limite de 100%, sem compensação entre exercícios", () => {
    const { run, tick } = setup();
    run('addExercise("Treino", "Prancha", "time", 1, 2)');
    run("playFinishSound = () => {}; startTimer(0, 0)");
    tick();
    assert.equal(run("groups[0].exercises[0].repeats"), 1);
    run('addExercise("Treino", "Flexão", "repetitions", 10, 2)');
    run("groups[0].exercises[0].repeats = 5; updateDOM()");
    assert.equal(run("listElement.children[0].children[0].children[1].children[0].textContent"),
        "2/4 • 50%");
    assert.equal(run('createGoalProgress(5, 2, "Meta").children[0].textContent'), "5/2 • 100%");
    assert.equal(run('createGoalProgress(5, 2, "Meta").children[1].value'), 2);
});

test("migração dos dois formatos antigos e novo dia preservam a meta", () => {
    const exercise = { name: "Prancha", seconds: 30, remaining: 0, repeats: 3, done: true };
    for (const data of [[exercise], [{ name: "Treino", exercises: [exercise] }]]) {
        const { run } = setup(data);
        assert.equal(run("groups[0].exercises[0].dailyGoal"), 1);
        assert.equal(run("groups[0].exercises[0].repeats"), 3);
    }
    const { run } = setup([{ name: "Treino", exercises: [{ ...exercise, dailyGoal: 4 }] }], "ontem");
    assert.equal(run("groups[0].exercises[0].dailyGoal"), 4);
    assert.equal(run("groups[0].exercises[0].repeats"), 0);
});

test("formulário rejeita metas inválidas e salva meta válida", () => {
    const { run, elements } = setup();
    elements.groupName.value = "Treino";
    elements.exerciseName.value = "Prancha";
    elements.exerciseType.value = "time";
    elements.exerciseValue.value = "30";
    for (const value of ["", "0", "-1", "1.5", "Infinity"]) {
        elements.exerciseDailyGoal.value = value;
        elements.addBtn.listeners.click();
        assert.equal(run("groups.length"), 0);
    }
    elements.exerciseDailyGoal.value = "3";
    elements.addBtn.listeners.click();
    assert.equal(run("groups[0].exercises[0].dailyGoal"), 3);
    assert.equal(elements.exerciseDailyGoal.value, "1");
});
