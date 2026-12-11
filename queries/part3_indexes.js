
/* global db, print, printjson */

const spotifyDB = db.getSiblingDB("spotify");
const tracks = spotifyDB.tracks;

// Завдання 1. Аналіз запиту та індексація

const filter = {
  track_genre: "pop",
  "audio_features.danceability": { $gte: 0.7 }
};

const sort = { popularity: -1 };


// ======================================================
// Крок 1. Перевірка наявних індексів
// ======================================================

print("\n=== Наявні індекси ===");
printjson(tracks.getIndexes());


// ======================================================
// Крок 2. Аналіз запиту без використання індексів
// ======================================================

print("\n=== BEFORE: Запит без індексу ===");

const beforeIndex = tracks
  .find(filter)
  .sort(sort)
  .hint({ $natural: 1 })
  .explain("executionStats");

printjson(beforeIndex.queryPlanner.winningPlan);
printjson(beforeIndex.executionStats);


// ======================================================
// Крок 3. Створення складеного індексу
// ======================================================

print("\n=== Створення індексу ===");

const indexName = tracks.createIndex(
  {
    track_genre: 1,
    popularity: -1,
    "audio_features.danceability": 1
  },
  {
    name: "genre_popularity_danceability_idx"
  }
);

print("Створено індекс: " + indexName);


// ======================================================
// Крок 4. Аналіз запиту після створення індексу
// ======================================================

print("\n=== AFTER: Запит після створення індексу ===");

const afterIndex = tracks
  .find(filter)
  .sort(sort)
  .explain("executionStats");

printjson(afterIndex.queryPlanner.winningPlan);
printjson(afterIndex.executionStats);


// ======================================================
// Крок 5. Порівняння результатів
// ======================================================

print("\n=== Порівняння BEFORE / AFTER ===");

printjson({
  before: {
    executionTimeMillis:
      beforeIndex.executionStats.executionTimeMillis,
    totalDocsExamined:
      beforeIndex.executionStats.totalDocsExamined,
    totalKeysExamined:
      beforeIndex.executionStats.totalKeysExamined,
    nReturned:
      beforeIndex.executionStats.nReturned
  },

  after: {
    executionTimeMillis:
      afterIndex.executionStats.executionTimeMillis,
    totalDocsExamined:
      afterIndex.executionStats.totalDocsExamined,
    totalKeysExamined:
      afterIndex.executionStats.totalKeysExamined,
    nReturned:
      afterIndex.executionStats.nReturned
  }
});


// ======================================================
// Крок 6. Перевірка створеного індексу
// ======================================================

print("\n=== Індекси після оптимізації ===");

printjson(tracks.getIndexes());



// Завдання 2. Індекс для інших полів

print("\n=== Завдання 2. Індекс для фонової музики ===");

const workFilter = {
  explicit: false,
  "audio_features.instrumentalness": { $gt: 0.5 },
  "audio_features.speechiness": { $lt: 0.1 }
};

// Крок 1. Аналіз запиту без індексу

print("\n=== BEFORE: Запит без індексу ===");

const workBeforeIndex = tracks
  .find(workFilter)
  .hint({ $natural: 1 })
  .explain("executionStats");

printjson(workBeforeIndex.queryPlanner.winningPlan);
printjson(workBeforeIndex.executionStats);


// Крок 2. Створення складеного індексу

print("\n=== Створення індексу ===");

const workIndexName = tracks.createIndex(
  {
    explicit: 1,
    "audio_features.instrumentalness": 1,
    "audio_features.speechiness": 1
  },
  {
    name: "explicit_instrumentalness_speechiness_idx"
  }
);

print("Створено індекс: " + workIndexName);


// Крок 3. Аналіз запиту після створення індексу

print("\n=== AFTER: Запит після створення індексу ===");

const workAfterIndex = tracks
  .find(workFilter)
  .explain("executionStats");

printjson(workAfterIndex.queryPlanner.winningPlan);
printjson(workAfterIndex.executionStats);


// Крок 4. Порівняння результатів

print("\n=== Порівняння BEFORE / AFTER ===");

printjson({
  before: {
    executionTimeMillis:
      workBeforeIndex.executionStats.executionTimeMillis,
    totalDocsExamined:
      workBeforeIndex.executionStats.totalDocsExamined,
    totalKeysExamined:
      workBeforeIndex.executionStats.totalKeysExamined,
    nReturned:
      workBeforeIndex.executionStats.nReturned
  },

  after: {
    executionTimeMillis:
      workAfterIndex.executionStats.executionTimeMillis,
    totalDocsExamined:
      workAfterIndex.executionStats.totalDocsExamined,
    totalKeysExamined:
      workAfterIndex.executionStats.totalKeysExamined,
    nReturned:
      workAfterIndex.executionStats.nReturned
  }
});


// Крок 5. Перевірка наявних індексів

print("\n=== Індекси після оптимізації ===");

printjson(tracks.getIndexes());



// Завдання 3. Покривний запит

print("\n=== Завдання 3. Covered Query ===");

const coveredFilter = {
  track_genre: "pop",
  popularity: { $gte: 70 }
};

// Крок 1. Звичайний запит без проєкції

print("\n=== Звичайний запит ===");

const regularQuery = tracks
  .find(coveredFilter)
  .explain("executionStats");

printjson(regularQuery.queryPlanner.winningPlan);
printjson(regularQuery.executionStats);


// Крок 2. Покривний запит із проєкцією

print("\n=== Покривний запит ===");

const coveredQuery = tracks
  .find(
    coveredFilter,
    {
      _id: 0,
      track_genre: 1,
      popularity: 1,
      "audio_features.danceability": 1
    }
  )
  .explain("executionStats");

printjson(coveredQuery.queryPlanner.winningPlan);
printjson(coveredQuery.executionStats);


// Крок 3. Порівняння результатів

print("\n=== Порівняння результатів ===");

printjson({
  regular: {
    executionTimeMillis:
      regularQuery.executionStats.executionTimeMillis,
    totalDocsExamined:
      regularQuery.executionStats.totalDocsExamined,
    totalKeysExamined:
      regularQuery.executionStats.totalKeysExamined,
    nReturned:
      regularQuery.executionStats.nReturned
  },

  covered: {
    executionTimeMillis:
      coveredQuery.executionStats.executionTimeMillis,
    totalDocsExamined:
      coveredQuery.executionStats.totalDocsExamined,
    totalKeysExamined:
      coveredQuery.executionStats.totalKeysExamined,
    nReturned:
      coveredQuery.executionStats.nReturned
  }
});
