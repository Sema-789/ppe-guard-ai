import argparse
import math
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
import requests


def percentile(values, p):
    if not values:
        return 0.0
    s = sorted(values)
    k = (len(s) - 1) * p
    f = math.floor(k)
    c = math.ceil(k)
    if f == c:
        return s[int(k)]
    return s[f] * (c - k) + s[c] * (k - f)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8000/api/schema/")
    parser.add_argument("--total", type=int, default=50)
    parser.add_argument("--concurrency", type=int, default=10)
    parser.add_argument("--token", default="")
    args = parser.parse_args()

    headers = {"Authorization": f"Bearer {args.token}"} if args.token else {}
    t_start = time.perf_counter()
    statuses = Counter()
    latencies_ms = []

    def worker(_):
        t0 = time.perf_counter()
        try:
            r = requests.get(args.url, headers=headers, timeout=30)
            return str(r.status_code), (time.perf_counter() - t0) * 1000
        except Exception as e:
            return f"ERR:{type(e).__name__}", (time.perf_counter() - t0) * 1000

    with ThreadPoolExecutor(max_workers=args.concurrency) as pool:
        futs = [pool.submit(worker, i) for i in range(args.total)]
        for f in as_completed(futs):
            code, ms = f.result()
            statuses[code] += 1
            latencies_ms.append(ms)

    elapsed_s = time.perf_counter() - t_start
    rps = args.total / elapsed_s if elapsed_s > 0 else 0.0
    print(f"URL={args.url} Total={args.total} Concurrency={args.concurrency} RPS={rps:.2f}")
    print("Statuses=", dict(statuses))
    print(
        f"Latency(ms) min={min(latencies_ms):.1f} p50={percentile(latencies_ms, 0.50):.1f} "
        f"p95={percentile(latencies_ms, 0.95):.1f} p99={percentile(latencies_ms, 0.99):.1f} "
        f"max={max(latencies_ms):.1f}"
    )


if __name__ == "__main__":
    main()
