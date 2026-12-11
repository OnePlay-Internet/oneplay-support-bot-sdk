/**
 * Angular integration, option B: a thin wrapper component around createSupportBot().
 * Copy this file into your app (Angular 16+, standalone). Option A — using the
 * <oneplay-support-bot> web component directly in a template — is in the README.
 */
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges
} from "@angular/core";
import {
  createSupportBot,
  type EventMap,
  type SupportBotInstance,
  type SupportBotOptions,
  type Theme,
  type UserProfile
} from "@oneplay/support-bot-sdk";

@Component({
  selector: "app-support-bot",
  standalone: true,
  template: "",
  styles: [":host { display: block; }"],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SupportBotComponent implements AfterViewInit, OnChanges, OnDestroy {
  /** Everything createSupportBot() accepts except `container`. Changing it rebuilds the widget. */
  @Input() options: Omit<SupportBotOptions, "container"> = {};
  /** Updated live, without resetting the conversation. */
  @Input() profile?: UserProfile;
  @Input() theme?: Theme;

  @Output() ticket = new EventEmitter<EventMap["ticket"]>();
  @Output() botError = new EventEmitter<EventMap["error"]>();

  private bot?: SupportBotInstance;

  constructor(
    private readonly host: ElementRef<HTMLElement>,
    private readonly zone: NgZone
  ) {}

  /** For template refs: `<app-support-bot #help />` then `help.instance?.open()`. */
  get instance(): SupportBotInstance | undefined {
    return this.bot;
  }

  ngAfterViewInit(): void {
    this.build();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.bot) return;
    if (changes["options"]) return this.build();
    if (changes["profile"]) this.bot.setProfile(this.profile);
    if (changes["theme"]) this.bot.setTheme(this.theme);
  }

  ngOnDestroy(): void {
    this.bot?.destroy();
  }

  private build(): void {
    this.bot?.destroy();
    // The widget manages its own DOM; keep its internal events out of change detection.
    this.bot = this.zone.runOutsideAngular(() =>
      createSupportBot({
        ...this.options,
        profile: this.profile ?? this.options.profile,
        theme: this.theme ?? this.options.theme,
        container: this.host.nativeElement,
        on: {
          ...this.options.on,
          ticket: (event) => {
            this.options.on?.ticket?.(event);
            this.zone.run(() => this.ticket.emit(event));
          },
          error: (event) => {
            this.options.on?.error?.(event);
            this.zone.run(() => this.botError.emit(event));
          }
        }
      })
    );
  }
}
