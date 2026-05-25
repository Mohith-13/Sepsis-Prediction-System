import math


RANGED_FIELDS = {
    "age": ("Age", 1, 120),
    "heart_rate": ("Heart Rate", 50, 150),
    "spo2": ("SpO2", 70, 100),
    "map": ("Mean Arterial Pressure (MAP)", 50, 250),
    "wbc": ("WBC", 4000, 16000),
    "lactate": ("Lactate", 0, 5),
}

TEMPERATURE_ERROR = "Temperature must be between 30°C and 45°C"


def _parse_number(data, field):
    value = data.get(field)
    if value is None or value == "":
        return None

    try:
        number = float(value)
    except (TypeError, ValueError):
        return None

    return number if math.isfinite(number) else None


def validate_clinical_inputs(data):
    errors = {}
    values = {}

    # These checks stop missing or out-of-range critical vitals before the ML model can run.
    for field, (label, min_value, max_value) in RANGED_FIELDS.items():
        number = _parse_number(data, field)
        if number is None or number < min_value or number > max_value:
            errors[field] = f"{label} must be between {min_value} and {max_value}"
        else:
            values[field] = number

    temperature = _parse_number(data, "temperature")
    if temperature is None or temperature < 30 or temperature > 45:
        errors["temperature"] = TEMPERATURE_ERROR
    else:
        values["temperature"] = temperature

    return errors, values
