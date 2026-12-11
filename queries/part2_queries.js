/* global db, print, printjson */

const spotifyDB = db.getSiblingDB("spotify");

// Завдання 1. Треки для вечірки

print("\n=== Завдання 1. Треки для вечірки ===");

const partyTracks = spotifyDB.tracks.find(
  {
    "audio_features.danceability": { $gt: 0.7 },
    "audio_features.energy": { $gt: 0.7 },
    duration_ms: { $gte: 180000, $lte: 300000 }
  },
  {
    _id: 0,
    track_name: 1,
    artists: 1,
    duration_sec: 1,
    "audio_features.danceability": 1,
    "audio_features.energy": 1
  }
).limit(10);

printjson(partyTracks.toArray());

// Завдання 2. Виконавці, у яких усі треки популярні

print("\n=== Завдання 2. Популярні виконавці ===");

const popularArtists = spotifyDB.tracks.aggregate([
  {
    $unwind: "$artists"
  },
  {
    $group: {
      _id: "$artists",
      track_count: { $sum: 1 },
      min_popularity: { $min: "$popularity" },
      avg_popularity: { $avg: "$popularity" }
    }
  },
  {
    $match: {
      track_count: { $gte: 3 },
      min_popularity: { $gte: 60 }
    }
  },
  {
    $sort: {
      avg_popularity: -1,
      track_count: -1,
      _id: 1
    }
  },
  {
    $limit: 20
  },
  {
    $project: {
      _id: 0,
      artist: "$_id",
      track_count: 1,
      min_popularity: { $round: ["$min_popularity", 1] },
      avg_popularity: { $round: ["$avg_popularity", 1] }
    }
  }
]);

printjson(popularArtists.toArray());


// Завдання 3. Нетипові треки

print("\n=== Завдання 3. Нетипові треки ===");

const outlierTracks = spotifyDB.tracks.aggregate([
  // Стадія 1. Групування треків за жанром
  {
    $group: {
      _id: "$track_genre",
      avg_tempo: { $avg: "$audio_features.tempo" },
      std_dev: { $stdDevPop: "$audio_features.tempo" },
      tracks: {
        $push: {
          _id: "$_id",
          track_name: "$track_name",
          popularity: "$popularity",
          artists: "$artists",
          audio_features: {
            tempo: "$audio_features.tempo"
          }
        }
      }
    }
  },

  // Стадія 2. Розрахунок порогу
  {
    $addFields: {
      outlier_threshold: {
        $add: [
          "$avg_tempo",
          { $multiply: [2, "$std_dev"] }
        ]
      }
    }
  },

  // Стадія 3. Вибір нетипових треків
  {
    $addFields: {
      outlier_tracks: {
        $filter: {
          input: "$tracks",
          as: "track",
          cond: {
            $gt: [
              "$$track.audio_features.tempo",
              "$outlier_threshold"
            ]
          }
        }
      }
    }
  },

  // Стадія 4. Формування результату
  {
    $project: {
      _id: 0,
      genre: "$_id",
      avg_tempo: { $round: ["$avg_tempo", 1] },
      outlier_threshold: {
        $round: ["$outlier_threshold", 1]
      },
      outlier_tracks: 1
    }
  },

  // Стадія 5. Сортування за жанром
  {
    $sort: { genre: 1 }
  }
]);

printjson(outlierTracks.toArray());

// Завдання 4. Треки для фонової роботи

print("\n=== Завдання 4. Треки для фонової роботи ===");

const backgroundTracks = spotifyDB.tracks.find(
  {
    "audio_features.loudness": { $lt: -10 },
    "audio_features.speechiness": { $lt: 0.1 },
    "audio_features.instrumentalness": { $gt: 0.5 },
    explicit: false
  },
  {
    _id: 0,
    track_name: 1,
    artists: 1,
    track_genre: 1,
    explicit: 1,
    "audio_features.loudness": 1,
    "audio_features.speechiness": 1,
    "audio_features.instrumentalness": 1
  }
).limit(10);

printjson(backgroundTracks.toArray());
