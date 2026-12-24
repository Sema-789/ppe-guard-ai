import time
from concurrent.futures import ThreadPoolExecutor, as_completed
import argparse
import requests

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8000/api/schema/")
    parser.add_argument("--total", type=int, default=30)
    parser.add_argument("--concurrency", type=int, default=10)
    args = parser.parse_args()

    def hit(_):
        t0 = time.perf_counter()
        try:
            r = requests.get(args.url, timeout=20)
            return r.status_code, (time.perf_counter() - t0) * 1000
        except Exception as e:
            return f"ERR:{type(e).__name__}", (time.perf_counter() - t0) * 1000

    results = []
    with ThreadPoolExecutor(max_workers=args.concurrency) as pool:
        futs = [pool.submit(hit, i) for i in range(args.total)]
        for f in as_completed(futs):
            results.append(f.result())

    ok = [ms for code, ms in results if code == 200]
    errs = [res for res in results if res[0] != 200]
    print(f"URL={args.url} Total={args.total} OK200={len(ok)} Err={len(errs)}")
    if ok:
        print(f"Latency(ms) min={min(ok):.1f} avg={sum(ok)/len(ok):.1f} max={max(ok):.1f}")
    if errs:
        print("SampleErr=", errs[0])

if __name__ == "__main__":
    main()
