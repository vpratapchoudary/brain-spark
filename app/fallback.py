"""General-knowledge practice bank used when no AI provider can answer.

English only and unrelated to the requested topic; the client says so.
"""

import random

from app.schemas import Question

# (question, options with the correct one first, hint, explanation)
BANK = [
    (
        "Which planet in our Solar System is famous for its prominent ring system?",
        ["Saturn", "Mars", "Venus", "Mercury"],
        "It is the sixth planet from the Sun and a gas giant.",
        "Saturn is surrounded by bright, wide rings made mostly of ice particles and rocky debris.",
    ),
    (
        "What process do green plants use to turn sunlight into food?",
        ["Photosynthesis", "Evaporation", "Condensation", "Fermentation"],
        "The word combines 'photo' (light) and 'synthesis' (putting together).",
        "During photosynthesis, plants use chlorophyll to convert sunlight, water, and carbon dioxide into glucose and oxygen.",
    ),
    (
        "Which organ pumps blood throughout the human body?",
        ["Heart", "Lungs", "Stomach", "Kidneys"],
        "It beats around 100,000 times every single day!",
        "The heart is a muscular organ that circulates oxygen-rich blood to every tissue in the body.",
    ),
    (
        "What is the largest ocean on Earth?",
        ["Pacific Ocean", "Atlantic Ocean", "Indian Ocean", "Arctic Ocean"],
        "It stretches between Asia/Australia and the Americas.",
        "The Pacific Ocean covers more than 30% of Earth's surface, making it the largest and deepest ocean.",
    ),
    (
        "How many continents are there on Earth?",
        ["7", "5", "6", "8"],
        "Africa, Antarctica, Asia, Australia, Europe, North America, and South America.",
        "Earth has 7 continents, with Asia being the largest by both land area and population.",
    ),
    (
        "Which gas do humans breathe in that is essential for survival?",
        ["Oxygen", "Helium", "Carbon Monoxide", "Neon"],
        "Trees and ocean algae produce much of this gas.",
        "Human cells require oxygen to convert food into usable energy through cellular respiration.",
    ),
    (
        "What force keeps planets in orbit around the Sun?",
        ["Gravity", "Magnetism", "Friction", "Static Electricity"],
        "Isaac Newton famously studied this force after observing a falling apple.",
        "Gravity is the attractive force between masses that keeps moons orbiting planets and planets orbiting the Sun.",
    ),
    (
        "Which animal is the largest mammal on Earth?",
        ["Blue Whale", "African Elephant", "Giraffe", "Great White Shark"],
        "It lives in the ocean and can grow up to 30 meters (100 feet) long.",
        "The Blue Whale is the largest animal ever known to have lived on Earth.",
    ),
    (
        "What is the boiling point of pure water at sea level?",
        ["100°C (212°F)", "50°C (122°F)", "0°C (32°F)", "200°C (392°F)"],
        "In the Celsius scale, this number is a clean triple-digit round figure.",
        "At standard atmospheric pressure, pure water boils and turns into steam at 100°C (212°F).",
    ),
    (
        "Which part of a plant anchors it into the soil and absorbs water?",
        ["Roots", "Petals", "Leaves", "Stamen"],
        "This part usually grows underground beneath the stem.",
        "Roots anchor the plant firmly in the ground and absorb water and minerals from the soil.",
    ),
    (
        "What is the closest star to Earth?",
        ["The Sun", "Proxima Centauri", "Sirius", "Polaris"],
        "It lights up our daytime sky!",
        "The Sun is our local star, located about 150 million kilometers (93 million miles) from Earth.",
    ),
    (
        "Which instrument is used to look closely at tiny cells and microorganisms?",
        ["Microscope", "Telescope", "Barometer", "Compass"],
        "Its name starts with 'micro-', meaning very small.",
        "A microscope uses lenses to magnify tiny objects that cannot be seen clearly with the naked eye.",
    ),
]


def offline_questions(count: int, rng: random.Random | None = None) -> list[Question]:
    rng = rng or random.Random()
    result = []
    for question, options, hint, explanation in rng.sample(BANK, min(count, len(BANK))):
        shuffled = rng.sample(options, len(options))
        result.append(
            Question(
                question=question,
                options=shuffled,
                correctIndex=shuffled.index(options[0]),
                hint=hint,
                explanation=explanation,
            )
        )
    return result
