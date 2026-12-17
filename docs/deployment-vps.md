# Running PartUni on the VPS

The backend and PostgreSQL run on a VPS shared with a Minecraft server. Caddy serves `https://partuni.werfish.site` (decision D21). Design: [superpowers/specs/2026-12-17-vps-deployment-design.md](superpowers/specs/2026-12-17-vps-deployment-design.md).

```
App -> https://partuni.werfish.site (Caddy, 443) -> 127.0.0.1:8080 (backend) -> localhost:5432 (PostgreSQL)
```

Commands assume Ubuntu 22.04 or newer. Run steps 1-7 on the VPS unless a step says otherwise.

## 1. Check that it fits

```bash
free -h
ps aux --sort=-rss | head -5
sudo ss -tulnp                      # TCP and UDP
cat /etc/os-release
java -version
update-alternatives --display java  # write down which Java is the default now
systemctl is-active postgresql
sudo ufw status
sudo iptables -S INPUT
```

Continue only if:
- nothing already listens on ports 80, 443, 8080 or 5432, and PostgreSQL is not already installed;
- `available` memory is at least 600 MB, or will be after lowering Minecraft's `-Xmx` by 512 MB;
- the system is Ubuntu 22.04 or newer.

If memory is too small, stop: keep the database on Neon instead (approach B in the design).

## 2. Add swap as a safety net

Skip if `swapon --show` already lists swap.

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-swappiness.conf
sudo sysctl --system
```

## 3. Install

```bash
sudo apt update
sudo apt install -y openjdk-21-jre-headless postgresql
```

Installing Java 21 can change the default `java`, which Minecraft may depend on. If step 1 showed another Java, check with `java -version` and switch back:

```bash
sudo update-alternatives --config java     # pick the one you wrote down
```

PartUni uses its own link to Java 21 (step 4), so it works either way.

Install Caddy from its official apt repository (https://caddyserver.com/docs/install#debian-ubuntu-raspbian), then stop it until step 6:

```bash
sudo systemctl stop caddy
```

## 4. Database and backend

On your computer, build the jar (Docker running) and copy the files over. `VPS` is your SSH login, such as `user@1.2.3.4`.

```bash
cd backend
./mvnw -B package
ssh VPS 'mkdir -p ~/partuni'
scp target/partuni-backend-*.jar VPS:partuni/app.jar
scp ../deploy/* src/main/resources/db/seed.sql VPS:partuni/
```

On the VPS:

```bash
cd ~/partuni
PGVER=$(ls /etc/postgresql)
sudo cp postgresql-partuni.conf /etc/postgresql/$PGVER/main/conf.d/partuni.conf
sudo systemctl restart postgresql

openssl rand -hex 24                                     # copy this: the database password
sudo -u postgres createuser --pwprompt partuni           # paste it
sudo -u postgres createdb --owner=partuni partuni

sudo useradd --system --no-create-home --shell /usr/sbin/nologin partuni
sudo install -D -m 644 app.jar /opt/partuni/app.jar
sudo ln -sfn /usr/lib/jvm/java-21-openjdk-$(dpkg --print-architecture) /opt/partuni/java
/opt/partuni/java/bin/java -version                      # must say 21
sudo install -D -m 600 partuni.env.example /etc/partuni/partuni.env
openssl rand -base64 48                                  # copy this: JWT_SECRET
sudo nano /etc/partuni/partuni.env                       # fill DATABASE_PASSWORD and JWT_SECRET
sudo cp partuni.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now partuni
curl -i http://127.0.0.1:8080/health                     # expect 200 (allow up to a minute)
```

If it does not start: `sudo journalctl -u partuni -n 50`.

## 5. Load the data and replace the public passwords

The passwords in the seed file are written in this repository, so change them **before** step 6.

```bash
cd ~/partuni
psql "host=localhost dbname=partuni user=partuni" -v ON_ERROR_STOP=1 -f seed.sql
bash set-seed-passwords.sh
```

The script asks for three passwords (student, recruiter, admin; 12 to 72 characters) and must end with `Changed the passwords of 6 seed accounts.`

## 6. Open it to the internet

1. In Cloudflare, `werfish.site` > DNS: add an `A` record, name `partuni`, the VPS's IPv4 address, proxy status **DNS only**.
2. Firewall. Open TCP 80 and 443 in your VPS provider's firewall panel. Never open 8080 or 5432. Then, depending on what step 1 showed:

   - **`ufw` is inactive:** leave it off. The backend and database only listen inside the VPS, and turning `ufw` on would block every port you forget, including SSH and Minecraft.
   - **`ufw` is active:** only add the two ports:

     ```bash
     sudo ufw allow 80/tcp
     sudo ufw allow 443/tcp
     ```

   - **`iptables -S INPUT` shows a `REJECT` or `DROP` rule** that `ufw` did not create (common on Oracle Cloud images): `ufw allow` has no effect. Add 80 and 443 above that rule, and keep a second SSH session open while you change it.

3. Start Caddy:

   ```bash
   sudo cp ~/partuni/Caddyfile /etc/caddy/Caddyfile
   sudo systemctl enable --now caddy
   sudo systemctl reload caddy
   ```

## 7. Check it

From your computer:

```bash
curl -i https://partuni.werfish.site/health          # 200
curl -m 5 http://VPS_IP:8080/health                  # must fail
curl -m 5 http://VPS_IP:5432                         # must fail to connect
cd backend
scripts/smoke.sh https://partuni.werfish.site path/to/cv-just-under-10MB.pdf
```

The smoke test creates test accounts with a password written in the script. Remove them right afterwards **on the VPS** by recreating the database. Caddy is disabled meanwhile, so a reboot cannot publish the seed passwords before you have replaced them:

```bash
sudo systemctl disable --now caddy
sudo systemctl stop partuni
sudo -u postgres dropdb partuni
sudo -u postgres createdb --owner=partuni partuni
sudo systemctl start partuni          # wait until /health answers on 127.0.0.1
# step 5, then:
sudo systemctl enable --now caddy
```

Then:
- Reboot test, at a time you have announced to Minecraft players: `sudo reboot` disconnects them, so first check that Minecraft starts again by itself (or know how you start it). Afterwards `/health` must answer without starting PartUni by hand.
- With people on Minecraft, run `vmstat 5`: the `si` and `so` columns should stay near 0.

## 8. Build the app

In `mobile/` on your computer:

```bash
npm install
eas build -p android --profile vps-preview
```

Install the APK, sign in as the student and open a CV.

## Updating the backend

```bash
# on your computer
cd backend && ./mvnw -B package && scp target/partuni-backend-*.jar VPS:partuni/app.jar
# on the VPS
sudo cp /opt/partuni/app.jar /opt/partuni/app.jar.previous
sudo install -m 644 ~/partuni/app.jar /opt/partuni/app.jar
sudo systemctl restart partuni
```

## Rolling back

```bash
sudo systemctl stop partuni
sudo cp /opt/partuni/app.jar.previous /opt/partuni/app.jar
sudo systemctl start partuni
```
