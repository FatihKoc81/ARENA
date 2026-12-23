cd /home/user/work
for a in "$@"; do python3 $a.py; HIK=1 python3 $a.py; done
echo BITTI
