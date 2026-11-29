(function() {
 const BLOG_CONFIG = {
   title: "So, I bought a ThinkPad",
   date_created: "2026-11-28",
   date_updated: null,
   tags: ["story", "linux", "rant"],
   preview_img: "https://storage.kuroma.dev/blog-images/thinkpad_thumb.jpg",
   pinned: false,
   content: `Literally as the title said, I bought a **[Lenovo ThinkPad]{rainbow}** and can now join the cool kids gang :)) If it's not obvious by me [glazing NixOS](https://kuroma.dev/index.html#/blog/the-nixos-experience) on the last post, of course I put NixOS on there.

#TOC

![Image](https://storage.kuroma.dev/blog-images/thinkpad_thumb.jpg){, 600, 600}

# Backstory

About a year ago my mom relinquished ownership of her old Microsoft Surface 7 pro. Despite **pro** being part of the name, the machine can only be described as a **["Sizzling Slab or Soldered Shit"]{color:red}** that's further bogged down by the bloat that is **[Windows 11]{color:blue}**. Even at the time of purchase, the machine is considered "midrange" at best, with a 10th gen laptop i5, 8GB of **soldered** ram, and 256GB of **soldered** storage. Years of use has worn its battery down to bare 40% of its original capacity, and if iFixit has taught me anything, it's that Microsoft Surface laptops of that era were the [absolute pinnacle of anti-repairability](https://www.ifixit.com/Device/Microsoft_Surface_Pro_7).

Since my previous tablet (Samsung Galaxy Tab S4) just kicked the bucket after nearly a decade of use, I naturally inherited my mom's old Surface to repurpose it as a writing tablet. Its primary use would be stylus writing and light browsing, as that's why I used my old tablet for. Microsoft sure as hell knew someone like me would attempt to undo their planned obsolescence and planned several bombs ahead:

- Replacing the battery requires disassembling the whole device, including undoing the screen adhesive.
- Touch/stylus drivers are proprietary and does not work on Linux.
- The best open source attempt to reverse engineer touch features (\`linux-surface\`) suffers from *phantom touches*.

Basically, either I use Linux and suffer from subpar stylus experience or bite the bullet and eat bloat with Windows. I did try to get Fedora Workstation (GNOME) to work without much success. Windows itself solved the phantom touch issue but introduced a totally preventable issue of RAM/CPU bloat, to the point where maintaining 1.5GHz on that CPU lead to extreme overheating and subsequent throttling.

> Whatever smooth-brained engineer decided to put an x86_64 chip in a tight, enclosed space without giving it active cooling should be forced daily drive said machine for a year as punishment. 

Yes, it was that bad. Even a stripped down and debloated Windows 10 LTSC Enterprise IoT build could not save this overheating slab of soldered shit from cooking itself into thermal throttling with only OneNote opened.

# The Search

For the few days I ran GNOME on my mom's old Surface, I actually came to enjoy GNOME as a tablet desktop environment of all things. GNOME has been in this limbo where it attempted to design its UI for mobile use in the rare event that mobile Linux took off. Though that did not happen, it left GNOME with a great UI for tablet use: large icons, gestures support, clutter free design, all features that works well for a dedicated light machine.

My tenacity to once again properly immerse in the GNOME tablet experience saw no end. Having suffered enough from the Surface overheating over the simplest of tasks while idling at half its RAM capacity, I've decided to replace this machine with something more tolerable. My first thought was actually getting a **[Framework 12]{color:green}** as I already owned a Framework 13 and personally appreciate Framework's mission, plus I already had a 32GB stick of SODIMM DDR5. Several reasons kept me from getting one though:

- **Terrible price/performance ratio**: while the repairability tax made sense for the 13 that's often compared to Macbooks, the 12's price of nearly 1k does not justify weak internals and poor chassis/display.
- **Subpar resale/repurpose potential**: the Framework 13 has an entire community around repurposing its internals into homelab nodes and handhelds, with my Ryzen 9 HX 370 probably remaining a capable CPU for years to come. Framework 12 uses far weaker internals that will depreciate in value in no time.

The fact is that x86_64 tablets are in an awkward position. Pure tablets have gravitated to using ARM chips and a locked-down appliance OS instead of general purpose machines. The only real "good, modern" x86_64 tablet is just the Framework 12, which comes at a horrible value as discussed.

This led me to look for USED convertible 2-in-1 laptops, eventually finding this beast of a laptop we'll discuss from here.

# The ThinkPad

## Specs

For **[\$140]{color:yellow}** (aka how much I could resell my mom's Surface pro), I bought this used Lenovo ThinkPad L13 Yoga (gen 1) packed with literally the same CPU, RAM, and Storage as the Surface pro. You might as me "then what's the difference?" well let me entertain you, for the simple addition of active cooling and removal of Windows makes a night and day difference

![Image](https://storage.kuroma.dev/blog-images/thinkpad_listing.png){ThinkPad L13 gen 1 from ebay}

First of all, yes, the RAM is soldered, unfortunately. The L390 (its previous generation) uses socketed RAM at the cost of an even older CPU. While I have a spare 8GB stick of DDR4 SODIMM I could use, I've decided that 8GB is enough for my dedicated use (stylus writing and light browsing), plus I wanted to prove that, with a lean setup, 8GB is enough for light use.

The storage, on the other hand, is upgradable, though with current SSD prices surges, I'd rather use network mounts to my NAS for storage than keeping a lot of things on the tablet itself. 

## NixOS

I wrote a flake option for this machine, named Gabriel (after the biblical messenger of God, following my biblical angel hostname theme), built on the headless flake with an additional layer of GNOME configuration. This NixOS GNOME [guide](https://wiki.nixos.org/wiki/GNOME) is surprisingly sufficient for configuring vanilla GNOME. With literally everything else configured for my other machines, installation went as smoothly as running about 5 commands over SSH. My configuration declares Ghostty as the default terminal (GNOME's terminal does not support multiplexing and image rendering) and Helium as the default browser (GNOME's browser does not support uBlock origin), replacing GNOME's defaults.

![Image](https://storage.kuroma.dev/blog-images/thinkpad_framework.jpg){NixOS Brothers, 600, 600}

## GNOME

GNOME doesn't disappoint as a tablet OS for the most part. With a capable machine like this, it idles at about 1.5GB of RAM used. With some browser tabs and Xournal++ opened, it consumes about 4GB, far less than windows which already started swapping at similar loads.

GNOME fails quite miserably when it comes to non-GNOME app support though. While GNOME itself supports touch, style, and auto rotate, the **on-screen keyboard** fails to activate consistently for non-GNOME apps (i.e. Ghostty and Helium) without a clear workaround. My fix is to simply manually trigger the keyboard using a swipe from the bottom edge when using these apps in tablet mode.

## Battery

At about 67% battery capacity, Windows 11 reported 2 hours of battery life at full charge when I first got it. My NixOS setup killed essentially all background services, extending the battery life to 4 hours of real-world use. A battery replacement would've easily put the tablet at 6 hours. While not as impressive as my Framework's 10 hours of real-world use, it is a massive step up from the Surface's barely 2 hour of overheating shitshow each time it's powered on.

![Image](https://storage.kuroma.dev/blog-images/thinkpad_battery_life.jpg){Ideal Battery Life, 600, 600}

# The Takeaway

If you need something to take away from my story: **__think twice before using Microsoft's products__**, whether that'd be hardware or OS. My whole experience just demonstrated that you're able to get a much more pleasant experience out of a weak machine using an appropriate Linux setup, whereas default Windows chokes old machines out of its last life. `
 };
 window.BLOG_CONFIG = BLOG_CONFIG;
 })();
 