import { Component, ElementRef, ViewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HeaderComponent } from '../header/header.component';
import { AddPostComponent } from './add-post/add-post.component';
import { StoryListComponent } from '../story-list/story-list.component';
import { CommonModule } from '@angular/common';
import { CommonService } from '../../services/common.service';
import { FormsModule } from '@angular/forms';
import { NzMessageService } from 'ng-zorro-antd/message';
import { ModalService } from '../../services/modal.service';
declare var $: any;

@Component({
  selector: 'app-home',
  imports: [HeaderComponent, AddPostComponent, CommonModule, StoryListComponent, FormsModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {

  feedData: any;
  userId: any;
  likeLoading: Record<string, boolean> = {};
  postComments: any[] = [];
  showCmt: { [key: string]: boolean } = {};
  currentOpenCommentBoxId: number | null = null;
  commentText: any;
  nestCmtText: any;
  cmtBtnLoader: boolean = false;
  shortTextLength: number = 170;
  commentsToShow: { [key: number]: number } = {}; // Track number of comments to show
  readonly defaultCommentsCount = 3;
  expandedComments: { [key: number]: boolean } = {};
  replies: { [key: number]: any[] } = {};
  isLoadingReplies: { [key: number]: boolean } = {};
  replyingTo: number | null = null;
  btnLoaderCmt: boolean = false;
  deleteId: any;
  deletePostId: any;
  loading: boolean = false;
  @ViewChild('closeModalDelete') closeModalDelete!: ElementRef;

  constructor(private commonService: CommonService, private router: Router, private toastr: NzMessageService, private modalService: ModalService) { }

  ngOnInit() {
    this.userId = localStorage.getItem('nariId');
    this.getDetails();
  }

  getDetails() {
    this.loading = true;
    this.commonService.get('post/feed').subscribe({
      next: (resp: any) => {
        this.loading = false;
        this.feedData = resp.data;
      },
      error: (error) => {
        this.loading = false;
        console.log(error || 'Something went wrong!');
      }
    });
  }

  openCreatePostModal(): void {
    this.modalService.openCreatePostModal();
  }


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

  toggleReply(commentId: number) {
    this.replyingTo = this.replyingTo === commentId ? null : commentId;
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

  getUserId(userId: any) {
    this.router.navigate(['/main/my-profile'], {
      queryParams: { userId: userId }
    });
  }

  getPostId(postId: any) {
    this.deletePostId = postId;
  }

  deletePost() {
    this.commonService.delete(`post/${this.deletePostId}`).subscribe({
      next: (resp: any) => {
        this.getDetails();
        this.closeModalDelete.nativeElement.click();
        this.toastr.success(resp.message);
      },
      error: error => {
        console.log(error.message);
      }
    });
  }


}
