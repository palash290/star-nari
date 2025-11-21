import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import { CommonService } from '../../services/common.service';

@Component({
  selector: 'app-story-viewer',
  imports: [CommonModule],
  templateUrl: './story-viewer.component.html',
  styleUrl: './story-viewer.component.css',
})
export class StoryViewerComponent {

  @Input() stories: any[] = [];
  @Input() activeIndex = 0;
  @Input() myStory: boolean = true;
  @Output() close = new EventEmitter<void>();
  @ViewChild('storyVideo') storyVideoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('closeModalDelete1') closeModalDelete1!: ElementRef;

  currentMediaIndex = 0;
  progress = 0;
  interval: any;
  isPaused = false;

  pressStartTime: number | null = null;
  pressThreshold = 200;
  isLongPress = false;

  get currentUser() {
    return this.stories[this.activeIndex];
  }

  get currentMedia() {
    return this.currentUser.media[this.currentMediaIndex];
  }

  constructor(private commonService: CommonService, private toastr: NzMessageService) { }

  ngOnInit() {
    this.startProgress();
  }

  currentProgressValue = 0; // store current progress during pause

  startProgress(resume = false) {
    clearInterval(this.interval);

    const media = this.currentMedia;
    const step = 100 / (media.duration * 10); // 10 updates per second

    // Only reset to 0 if it's a new media, not a resume
    if (!resume) {
      this.progress = 0;
    }

    this.interval = setInterval(() => {
      if (!this.isPaused) {
        this.progress += step;
        this.currentProgressValue = this.progress; // keep track of where we are
        if (this.progress >= 100) {
          this.nextMedia();
        }
      }
    }, 100);
  }

  pause() {
    this.isPaused = true;
    this.pressStartTime = Date.now();

    clearInterval(this.interval);

    const videoEl = this.storyVideoRef?.nativeElement;
    if (videoEl && !videoEl.paused) {
      videoEl.pause();
    }

    // Save current progress value
    this.currentProgressValue = this.progress;
  }

  resume(event?: MouseEvent | TouchEvent) {
    const pressDuration = Date.now() - (this.pressStartTime || 0);
    this.isPaused = false;

    // If this was a long press, mark it — but clear it shortly after so future taps work
    if (pressDuration > this.pressThreshold) {
      this.isLongPress = true;
      // prevent the tap-zone click in some browsers (optional)
      event?.stopPropagation();

      // clear the long-press flag after 250ms so later taps still work
      setTimeout(() => {
        this.isLongPress = false;
      }, 250);
    }

    const videoEl = this.storyVideoRef?.nativeElement;
    if (videoEl && videoEl.paused) {
      videoEl.play();
    }

    // Resume progress from saved value
    this.progress = this.currentProgressValue;
    this.startProgress(true);

    this.pressStartTime = null;
  }

  getProgress(index: number): number {
    if (index < this.currentMediaIndex) return 100;
    if (index === this.currentMediaIndex) return this.progress;
    return 0;
  }

  nextMedia() {
    if (this.isLongPress) {
      return;
    }

    clearInterval(this.interval);
    this.isPaused = false;
    this.isLongPress = false;

    if (this.currentMediaIndex < this.currentUser.media.length - 1) {
      this.currentMediaIndex++;
      this.startProgress();
    } else {
      this.nextUser();
    }

    const videoEl = this.storyVideoRef?.nativeElement;
    if (videoEl) {
      videoEl.currentTime = 0;
      videoEl.play();
    }
  }


  prevMedia() {
    if (this.isLongPress) return;

    clearInterval(this.interval);
    this.isPaused = false;      // ✅ ensure resume state
    this.isLongPress = false;   // ✅ reset long press

    if (this.currentMediaIndex > 0) {
      this.currentMediaIndex--;
      this.startProgress();
    } else {
      this.prevUser();
    }

    const videoEl = this.storyVideoRef?.nativeElement;
    if (videoEl) {
      videoEl.currentTime = 0;
      videoEl.play();
    }
  }

  nextUser() {
    if (this.activeIndex < this.stories.length - 1) {
      this.activeIndex++;
      this.currentMediaIndex = 0;
      this.startProgress();
    } else {
      this.close.emit();
    }
  }

  ngOnDestroy() {
    clearInterval(this.interval);
  }

  prevUser() {
    if (this.activeIndex > 0) {
      this.activeIndex--;
      this.currentMediaIndex = this.stories[this.activeIndex].media.length - 1;
      this.startProgress();
    } else {
      this.close.emit();
    }
  }

  isCommentFocused = false;

  onCommentFocus() {
    // debugger
    this.isCommentFocused = true;
    if (!this.isMobile()) {
      this.pause();
    }
  }

  onCommentBlur() {
    // debugger
    this.isCommentFocused = false;
    if (!this.isMobile()) {
      this.resume();
    }
  }

  // Helper to detect mobile
  isMobile(): boolean {
    return /Mobi|Android/i.test(navigator.userAgent);
  }

  deleteStoryId: any;

  getPostId(postId: any) {
    this.deleteStoryId = postId.media[0].post_id;
  }

  deleteStory() {
    this.commonService.delete(`post/stories/${this.deleteStoryId}`).subscribe({
      next: (resp: any) => {
        this.toastr.success(resp.message);
        this.onChildButtonClick();
        this.close.emit();
        this.closeModalDelete1.nativeElement.click();
      },
      error: error => {
        console.log(error.message);
      }
    });
  }

  @Output() childButtonClicked = new EventEmitter<void>();

  onChildButtonClick() {
    this.childButtonClicked.emit();
  }


}
