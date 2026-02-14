#!/usr/bin/env python3
"""
Utility to train the local ML model from the command line.
Usage: python services/train_ml.py --samples 20000
"""
import argparse
import requests


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--samples', type=int, default=20000)
    parser.add_argument('--server', type=str, default='http://localhost:8501')
    args = parser.parse_args()

    resp = requests.post(f'{args.server}/api/train', json={'samples': args.samples})
    print(resp.status_code, resp.text)


if __name__ == '__main__':
    main()
