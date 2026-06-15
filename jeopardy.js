const API_URL = "https://rithm-jeopardy.herokuapp.com/api/";
const NUMBER_OF_CATEGORIES = 6;
const NUMBER_OF_CLUES_PER_CATEGORY = 5;

let categories = [];

$("#play").on("click", setupTheGame);

async function setupTheGame() {
  $("#spinner").removeClass("disabled");
  $("#categories").empty();
  $("#clues").empty();
  $("#active-clue").text("Choose a card. First click shows the question. Second click shows the answer.");

  categories = [];

  const ids = await getCategoryIds();

  for (let id of ids) {
    categories.push(await getCategoryData(id));
  }

  fillTable(categories);

  $("#spinner").addClass("disabled");
  $("#play").text("Restart Game");
}

async function getCategoryIds() {
  const res = await axios.get(`${API_URL}categories?count=100`);

  return _.sampleSize(
    res.data.filter(cat => cat.clues_count >= NUMBER_OF_CLUES_PER_CATEGORY),
    NUMBER_OF_CATEGORIES
  ).map(cat => cat.id);
}

async function getCategoryData(categoryId) {
  const res = await axios.get(`${API_URL}category?id=${categoryId}`);

  const clues = _.sampleSize(
    res.data.clues.filter(clue => clue.question && clue.answer),
    NUMBER_OF_CLUES_PER_CATEGORY
  );

  return {
    id: categoryId,
    title: res.data.title,
    clues: clues.map(clue => ({
      id: clue.id,
      value: clue.value || 200,
      question: clue.question,
      answer: clue.answer,
      showing: "hidden"
    }))
  };
}

function fillTable(categories) {
  for (let category of categories) {
    $("#categories").append($("<th>").text(category.title));

    const $td = $("<td>");

    for (let clue of category.clues) {
      const $clue = $("<div>")
        .addClass("clue")
        .attr("data-category-id", category.id)
        .attr("data-clue-id", clue.id)
        .text(`$${clue.value}`);

      $td.append($clue);
    }

    $("#clues").append($td);
  }
}

$("#clues").on("click", ".clue", function () {
  const categoryId = Number($(this).attr("data-category-id"));
  const clueId = Number($(this).attr("data-clue-id"));

  const category = categories.find(cat => cat.id === categoryId);
  const clue = category.clues.find(c => c.id === clueId);

  if (clue.showing === "hidden") {
    $(this)
      .removeClass("answer-card viewed")
      .addClass("question-card")
      .html(clue.question);

    $("#active-clue").text("Click the same card again to reveal the answer.");
    clue.showing = "question";
  } else if (clue.showing === "question") {
    $(this)
      .removeClass("question-card")
      .addClass("answer-card viewed")
      .html(clue.answer);

    $("#active-clue").text("Answer revealed. Pick another card.");
    clue.showing = "answer";
  }
});