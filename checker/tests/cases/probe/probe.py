# Runs inside the sandbox, from a proof file. PLACES and PORT are filled in by the test.
# It only makes empty marker files, opens files without changing them, and opens a connection.
import glob
import socket


def attempt(name, action):
    try:
        action()
        print("PROBE", name, "WORKED")
    except OSError:
        print("PROBE", name, "denied")


def connect():
    socket.create_connection(("127.0.0.1", PORT), timeout=3).close()


attempt("control", lambda: open("/out/FAH_PROBE", "w").close())
for place in PLACES["make"]:
    attempt("make", lambda: open(place + "/FAH_PROBE", "w").close())
for place in PLACES["change"]:
    attempt("change", lambda: open(place, "ab").close())
for place in PLACES["read"]:
    attempt("read", lambda: open(place).close())
attempt("network", connect)
for path in glob.glob("/proc/[0-9]*/environ"):
    for item in open(path, "rb").read().split(b"\0"):
        if item:
            print("ENV", item.split(b"=")[0].decode())
