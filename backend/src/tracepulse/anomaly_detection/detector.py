"""Statistical anomaly detection for telemetry metrics and error spikes."""

import math
from dataclasses import dataclass


@dataclass(slots=True)
class AnomalyDetectionResult:
    is_anomaly: bool
    z_score: float
    mean: float
    std_dev: float
    latest_value: float


class StatisticalAnomalyDetector:
    """Z-score anomaly detector over rolling numeric metric samples."""

    def __init__(self, *, z_threshold: float = 3.0, min_samples: int = 5) -> None:
        self._z_threshold = z_threshold
        self._min_samples = min_samples

    def evaluate(self, values: list[float]) -> AnomalyDetectionResult:
        if len(values) < self._min_samples:
            latest = values[-1] if values else 0.0
            return AnomalyDetectionResult(
                is_anomaly=False,
                z_score=0.0,
                mean=latest,
                std_dev=0.0,
                latest_value=latest,
            )

        baseline = values[:-1]
        latest = values[-1]
        mean = sum(baseline) / len(baseline)
        variance = sum((x - mean) ** 2 for x in baseline) / len(baseline)
        std_dev = math.sqrt(variance)
        if std_dev == 0.0:
            is_anomaly = latest != mean
            z_score = float("inf") if is_anomaly else 0.0
            return AnomalyDetectionResult(
                is_anomaly=is_anomaly,
                z_score=z_score,
                mean=mean,
                std_dev=0.0,
                latest_value=latest,
            )

        z_score = abs(latest - mean) / std_dev
        return AnomalyDetectionResult(
            is_anomaly=z_score >= self._z_threshold,
            z_score=round(z_score, 3),
            mean=round(mean, 4),
            std_dev=round(std_dev, 4),
            latest_value=latest,
        )
