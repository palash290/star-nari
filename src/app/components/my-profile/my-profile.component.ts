import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { environment } from '../../../environments/environment';
import { CommonModule } from '@angular/common';
import { Location } from '@angular/common';
import { PhotoEditorSDKUI, EditorApi } from 'photoeditorsdk/no-polyfills';
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { HeaderComponent } from '../header/header.component';
import { CommonService } from '../../services/common.service';
import { FormsModule } from '@angular/forms';

const license = environment.photoEditorLicense;

@Component({
  selector: 'app-my-profile',
  imports: [CommonModule, RouterLink, HeaderComponent, FormsModule],
  templateUrl: './my-profile.component.html',
  styleUrl: './my-profile.component.css'
})
export class MyProfileComponent {

  data: any;
  dob: any;
  followers: any;
  following: any;
  singleUserId: any;
  feedData: any;
  btnLoader: boolean = false;
  followId: any;
  postId: any;
  userId: any;
  loading: any;

  constructor(private commonService: CommonService, private route: ActivatedRoute, private location: Location, private router: Router) { }

  ngOnInit() {
    this.userId = localStorage.getItem('nariId');
    this.route.queryParams.subscribe(params => {
      this.singleUserId = params['userId'];
      // console.log('UserID:', this.userId);
    });
    this.getDetails();
  }

  backClicked() {
    this.location.back();
  }

  getDetails() {
    this.loading = true;
    this.commonService.get(this.singleUserId ? `user/profile/${this.singleUserId}` : 'user/profile').subscribe({
      next: (resp: any) => {
        this.loading = false;
        this.data = resp.data;
        this.dob = this.getAge(resp.data.dob);
        this.getFeed();
      },
      error: (error) => {
        this.loading = false;
        console.log(error || 'Something went wrong!');
      }
    });
  }

  getFollowers() {
    this.commonService.get(this.singleUserId ? `user/followers/other/${this.singleUserId}` : `user/followers/${this.data.user_id}`).subscribe({
      next: (resp: any) => {
        this.followers = resp.data;
      },
      error: (error) => {
        console.log(error || 'Something went wrong!');
      }
    });
  }

  getFollowing() {
    this.commonService.get(this.singleUserId ? `user/followings/other/${this.singleUserId}` : `user/followings/${this.data.user_id}`).subscribe({
      next: (resp: any) => {
        this.following = resp.data;
      },
      error: (error) => {
        console.log(error || 'Something went wrong!');
      }
    });
  }

  toggleFollowCoach(user_id: any) {
    //this.isLike = !this.isLike;
    this.followId = user_id;
    this.btnLoader = true

    this.commonService.patch(`user/follow/${user_id}`, null).subscribe({
      next: resp => {
        console.log(resp);
        this.btnLoader = false;
        this.getFollowers();
        this.getFollowing();
        this.getDetails();
        // this.service.triggerRefresh();
      },
      error: error => {
        this.btnLoader = false
        console.log(error.message)
      }
    });
  }

  createChatRoom(user_id: any) {
    const data = {
      "type": "single",
      "user_id": user_id
    }

    this.loading = true
    this.commonService.post(`chat/createChat`, data).subscribe({
      next: (resp: any) => {
        // debugger
        this.loading = false
        if (resp.data.chat_id) {
          this.router.navigate(['/main/chats'], {
            queryParams: { userId: resp.data.chat_id }
          });
        } else {
          this.router.navigate(['/main/chats'], {
            queryParams: { userId: resp.data.id }
          });
        }

      },
      error: error => {
        this.loading = false
      }
    });
  }


  getAge(dobString: any) {
    const dob = new Date(dobString);

    // ✅ Use UTC values so timezone does NOT shift the date
    const dobYear = dob.getUTCFullYear();
    const dobMonth = dob.getUTCMonth();
    const dobDate = dob.getUTCDate();

    const today = new Date();
    const todayYear = today.getUTCFullYear();
    const todayMonth = today.getUTCMonth();
    const todayDate = today.getUTCDate();

    let age = todayYear - dobYear;

    // ✅ If birthday hasn't occurred yet this year
    if (todayMonth < dobMonth || (todayMonth === dobMonth && todayDate < dobDate)) {
      age--;
    }

    return age;
  }

  getFeed() {
    this.commonService.get(this.singleUserId ? `post/others-feed?profile_user_id=${this.singleUserId}` : 'post/my-posts-gallery').subscribe({
      next: (resp: any) => {
        this.feedData = resp.data;
      },
      error: (error) => {
        console.log(error || 'Something went wrong!');
      }
    });
  }

  getPostId(postId: any) {
    this.postId = postId;
    this.getSinglePost();
  }

  singlePostData: any;

  getSinglePost() {
    this.commonService.get(`post/${this.postId}`).subscribe({
      next: (resp: any) => {
        this.singlePostData = resp.data;
      },
      error: (error) => {
        console.log(error || 'Something went wrong!');
      }
    });
  }

  likeLoading: Record<string, boolean> = {};

  toggleLike(feed: any) {
    // prevent double clicks
    if (this.likeLoading[feed.post_id]) return;
    this.likeLoading[feed.post_id] = true;

    // normalize current state (works for 0/1 or boolean)
    const wasLiked = !!Number(feed.is_liked);
    const oldLikes = Number(feed.total_likes) || 0;

    // compute new state
    const newLiked = !wasLiked;
    const newLikes = newLiked ? oldLikes + 1 : Math.max(0, oldLikes - 1);

    // Optimistically update UI
    feed.is_liked = newLiked ? 1 : 0;
    feed.total_likes = newLikes;

    const payLoad = { post_id: String(feed.post_id) };

    this.commonService.patch(`post/like`, payLoad).subscribe({
      next: (resp: any) => {
        // if API returns canonical like state, sync it:
        if (resp && resp.data && typeof resp.data.is_liked !== 'undefined') {
          feed.is_liked = Number(resp.data.is_liked);
        }
        if (resp && resp.data && typeof resp.data.total_likes !== 'undefined') {
          feed.total_likes = Number(resp.data.total_likes);
        }

        this.likeLoading[feed.post_id] = false;
      },
      error: () => {
        // revert UI on error
        feed.is_liked = wasLiked ? 1 : 0;
        feed.total_likes = oldLikes;
        this.likeLoading[feed.post_id] = false;
      }
    });
  }



  postComments: any[] = [];
  showCmt: { [key: string]: boolean } = {};
  currentOpenCommentBoxId: number | null = null;
  commentText: any;
  nestCmtText: any;
  cmtBtnLoader: boolean = false;
  shortTextLength: number = 170;
  commentsToShow: { [key: number]: number } = {}; // Track number of comments to show
  readonly defaultCommentsCount = 3;

  getPostComments(postId: any) {
    this.commonService.get(`comment/${postId}`).subscribe({
      next: (resp: any) => {
        this.postComments = resp.data?.map((item: any) => ({ ...item, isExpanded: false }));
        this.commentsToShow[postId] = this.defaultCommentsCount;
      },
      error: error => {
        console.log(error.message)
      }
    });
  }

  toggleCommentBox(id: number): void {
    if (this.currentOpenCommentBoxId == id) {
      this.commentText = '';
      this.showCmt[id] = !this.showCmt[id];
      if (!this.showCmt[id]) {
        this.currentOpenCommentBoxId = null;
      }
    } else {
      this.showCmt[this.currentOpenCommentBoxId || -1] = false;
      this.currentOpenCommentBoxId = id;
      this.showCmt[id] = true;
      this.getPostComments(id);
      this.commentText = '';
    }
  }

  addComment(feed: any) {
    if (this.cmtBtnLoader) {
      return; // Prevent multiple submissions
    }
    const trimmedMessage = this.commentText?.trim();
    if (trimmedMessage === '') {
      return;
    }

    if (feed.total_comments >= 0) {
      feed.total_comments++;
    }

    const payLoad = {
      post_id: feed.post_id.toString(),
      body: this.commentText.toString()
    };

    this.cmtBtnLoader = true;
    this.commonService.post(`comment`, payLoad).subscribe({
      next: (response: any) => {
        console.log(response)
        this.commentText = '';
        this.getPostComments(feed.post_id);
        this.cmtBtnLoader = false;
      },
      error: (error) => {
        console.error('Upload error', error);
        this.cmtBtnLoader = false;
      }
    });
  }

  addNestedComment(feed: any) {
    if (this.cmtBtnLoader) {
      return; // Prevent multiple submissions
    }
    const trimmedMessage = this.nestCmtText?.trim();
    if (trimmedMessage === '') {
      return;
    }

    if (feed.total_comments >= 0) {
      feed.total_comments++;
    }

    let payLoad: any = {
      post_id: feed.post_id.toString(),
      body: this.nestCmtText.toString(),
      parent_comment_id: feed.comment_id.toString()
    };

    this.cmtBtnLoader = true;
    this.commonService.post(`comment`, payLoad).subscribe({
      next: (response: any) => {
        console.log(response)
        this.nestCmtText = '';
        // this.toggleReplies(feed.comment_id);
        this.loadReplies(feed.comment_id);
        this.expandedComments[feed.comment_id] = true; // keep replies open

        this.cmtBtnLoader = false;
      },
      error: (error) => {
        console.error('Upload error', error);
        this.cmtBtnLoader = false;
      }
    });
  }

  expandedComments: { [key: number]: boolean } = {};
  replies: { [key: number]: any[] } = {};
  isLoadingReplies: { [key: number]: boolean } = {};

  toggleReplies(commentId: any) {
    this.expandedComments[commentId] = !this.expandedComments[commentId];

    if (this.expandedComments[commentId]) {
      this.loadReplies(commentId);
    }
  }


  loadReplies(commentId: number) {
    this.isLoadingReplies[commentId] = true;

    this.commonService.get(`comment/nested/${commentId}`).subscribe({
      next: (resp: any) => {
        this.isLoadingReplies[commentId] = false;
        this.replies[commentId] = resp.data || [];
      },
      error: (error) => {
        this.isLoadingReplies[commentId] = false;
        console.error('Error fetching replies:', error);
      }
    });
  }

  loadMoreComments(id: number): void {
    this.commentsToShow[id] += 2; // Load 2 more comments
  }

  toggleCommentText(index: number): void {
    this.postComments[index].isExpanded = !this.postComments[index].isExpanded;
  }

  shouldShowLoadMore(id: number): boolean {
    return this.postComments && this.postComments?.length > this.commentsToShow[id];
  }

  toggleContent(index: number): void {
    this.feedData[index].isExpanded = !this.feedData[index].isExpanded;
  }

  shouldShowReadMore(text: string): boolean {
    return text?.length > this.shortTextLength;
  }

  replyingTo: number | null = null;

  toggleReply(commentId: number) {
    this.replyingTo = this.replyingTo === commentId ? null : commentId;
  }

  btnLoaderCmt: boolean = false;
  deleteId: any;

  deleteNestedComment(cmtId: any, nestedCmtId: any) {

    this.deleteId = nestedCmtId;
    this.btnLoaderCmt = true;
    this.commonService.delete(`comment/${nestedCmtId}`).subscribe({
      next: resp => {
        this.loadReplies(cmtId);
        this.btnLoaderCmt = false;
      },
      error: error => {
        console.log(error.message);
        this.btnLoaderCmt = false;
      }
    });
  }

  deleteComment(cmtId: any, item: any) {
    if (item.total_comments >= 0) {
      item.total_comments--;
    }
    this.deleteId = cmtId;
    this.btnLoaderCmt = true;
    this.commonService.delete(`comment/${cmtId}`).subscribe({
      next: resp => {
        this.getPostComments(item.post_id);
        this.btnLoaderCmt = false;
      },
      error: error => {
        console.log(error.message);
        this.btnLoaderCmt = false;
      }
    });
  }




  @Input()
  public src: string = '';

  @ViewChild('psdkContainer', { static: false })
  private container: ElementRef<HTMLDivElement> | null = null;

  @ViewChild('fileInput', { static: false })
  private fileInput!: ElementRef<HTMLInputElement>;

  public editor: EditorApi | null = null;

  ngAfterViewInit() {
    this.initEditor('');
  }

  async initEditor(imageUrl: string) {
    try {
      if (this.editor) {
        this.editor.dispose();
      }

      this.editor = await PhotoEditorSDKUI.init({
        license,
        container: this.container ? this.container.nativeElement : '',
        image: imageUrl || 'https://img.ly/static/libraries/unsplash/raw/PZAxzN5DPkc.jpg',
        // video: imageUrl,
        assetBaseUrl: '/assets/photoeditorsdk',
      });
    } catch (error) {
      console.log(error);
    }
  }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async () => {
        const imageUrl = reader.result as string;
        await this.initEditor(imageUrl);
      };
      reader.readAsDataURL(file);
    }
  }

  openFilePicker(): void {
    this.fileInput.nativeElement.click();
  }


}