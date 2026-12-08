# Speech-to-text results on the Jua test set

Written by `scripts/eval_stt.py --summary`. WER = word error rate: 0.10 means 1 word in 10 is wrong (lower is better). Speed = seconds of processing per second of speech (below 1.0 is faster than real time).

| Option | Language | Clips | Failed | WER | Avg seconds per clip | Speed |
|---|---|---|---|---|---|---|
| groq:whisper-large-v3-turbo | English | 30 | 0 | 0.05 | 4.7 | 0.49 |
| groq:whisper-large-v3 | English | 30 | 0 | 0.05 | 6.2 | 0.64 |
| local:medium | English | 30 | 0 | 0.07 | 11.9 | 1.23 |
| deepgram:nova-3 | English | 30 | 0 | 0.07 | 5.0 | 0.52 |
| deepgram:nova-2 | English | 30 | 0 | 0.07 | 9.7 | 1.00 |
| local:small | English | 30 | 0 | 0.10 | 3.9 | 0.41 |
| groq:whisper-large-v3-turbo | Dholuo | 40 | 0 | 0.81 | 4.2 | 0.33 |
| local:medium | Dholuo | 40 | 0 | 0.84 | 16.2 | 1.29 |
| groq:whisper-large-v3 | Dholuo | 40 | 0 | 0.85 | 4.9 | 0.39 |
| deepgram:nova-3@multi | Dholuo | 18 | 0 | 0.87 | 8.6 | 0.66 |
| local:small | Dholuo | 40 | 0 | 0.87 | 7.8 | 0.62 |
| deepgram:nova-3 | Dholuo | 40 | 0 | 0.92 | 5.4 | 0.43 |
| deepgram:nova-2 | Dholuo | 40 | 40 | 1.00 | 0.0 | 0.00 |
| deepgram:nova-3 | Kiswahili | 60 | 0 | 0.13 | 7.8 | 0.55 |
| groq:whisper-large-v3-turbo | Kiswahili | 60 | 0 | 0.34 | 7.5 | 0.53 |
| groq:whisper-large-v3 | Kiswahili | 60 | 0 | 0.36 | 13.5 | 0.96 |
| local:medium | Kiswahili | 60 | 0 | 0.56 | 16.0 | 1.13 |
| local:small | Kiswahili | 60 | 0 | 0.76 | 6.0 | 0.43 |
| deepgram:nova-3@multi | Kiswahili | 60 | 0 | 0.91 | 10.5 | 0.75 |
| deepgram:nova-2 | Kiswahili | 60 | 60 | 1.00 | 0.0 | 0.00 |
